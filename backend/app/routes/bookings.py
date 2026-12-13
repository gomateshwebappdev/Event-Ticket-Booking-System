from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status

from app.auth import get_current_user, require_admin
from app.database import query_json, query_one, sql_string
from app.schemas.booking import BookingCreate, BookingResponse

router = APIRouter(prefix="/api/bookings", tags=["Bookings"])


def booking_json(booking_id: int):
    return query_one(
        "SELECT row_to_json(t) FROM ("
        "SELECT booking_id, user_id, event_id, tickets, ticket_price, total_price, "
        "booking_date, status FROM bookings "
        f"WHERE booking_id = {int(booking_id)}"
        ") t"
    )


@router.post("/", response_model=BookingResponse, status_code=status.HTTP_201_CREATED)
def create_booking(payload: BookingCreate, current_user: dict = Depends(get_current_user)):
    if payload.tickets < 1:
        raise HTTPException(status_code=400, detail="Ticket count must be a whole number of at least 1")

    event = query_one(
        "SELECT row_to_json(t) FROM ("
        "SELECT event_id, event_name, event_date, ticket_price, seats_available "
        "FROM events "
        f"WHERE event_id = {payload.event_id}"
        ") t"
    )
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    event_date = datetime.fromisoformat(str(event["event_date"]).replace("Z", "+00:00"))
    if event_date.tzinfo:
        event_date = event_date.replace(tzinfo=None)
    if event_date <= datetime.now():
        raise HTTPException(status_code=400, detail="Cannot book an event that has already started")
    if payload.tickets > event["seats_available"]:
        raise HTTPException(
            status_code=400,
            detail=f"Only {event['seats_available']} seats are available",
        )

    booking = query_one(
        "WITH locked_event AS ("
        "SELECT event_id, ticket_price, seats_available FROM events "
        f"WHERE event_id = {payload.event_id} AND event_date > CURRENT_TIMESTAMP "
        "FOR UPDATE"
        "), updated_event AS ("
        "UPDATE events e SET seats_available = e.seats_available - " + str(payload.tickets)
        + " FROM locked_event le "
        "WHERE e.event_id = le.event_id AND e.seats_available >= " + str(payload.tickets)
        + " RETURNING e.event_id, e.ticket_price"
        "), inserted AS ("
        "INSERT INTO bookings (user_id, event_id, tickets, ticket_price, total_price, booking_date, status) "
        "SELECT " + str(current_user["user_id"]) + ", ue.event_id, " + str(payload.tickets)
        + ", ue.ticket_price, ue.ticket_price * " + str(payload.tickets)
        + ", CURRENT_TIMESTAMP, 'confirmed' FROM updated_event ue "
        "RETURNING *"
        ") SELECT row_to_json(t) FROM ("
        "SELECT booking_id, user_id, event_id, tickets, ticket_price, total_price, "
        "booking_date, status FROM inserted"
        ") t"
    )
    if not booking:
        raise HTTPException(
            status_code=400,
            detail=f"Only {event['seats_available']} seats are available",
        )
    return booking


@router.get("/my", response_model=list[BookingResponse])
def get_my_bookings(current_user: dict = Depends(get_current_user)):
    return query_json(
        "SELECT COALESCE(json_agg(row_to_json(t)), '[]'::json) FROM ("
        "SELECT booking_id, user_id, event_id, tickets, ticket_price, total_price, "
        "booking_date, status FROM bookings "
        f"WHERE user_id = {current_user['user_id']} "
        "ORDER BY booking_date DESC"
        ") t"
    ) or []


@router.get("/admin", response_model=list[BookingResponse])
def get_all_bookings(_admin: dict = Depends(require_admin)):
    return query_json(
        "SELECT COALESCE(json_agg(row_to_json(t)), '[]'::json) FROM ("
        "SELECT b.booking_id, b.user_id, b.event_id, b.tickets, b.ticket_price, b.total_price, "
        "b.booking_date, b.status, u.full_name AS user_name, u.email AS user_email, "
        "e.event_name AS event_name "
        "FROM bookings b "
        "JOIN users u ON u.user_id = b.user_id "
        "JOIN events e ON e.event_id = b.event_id "
        "ORDER BY b.booking_date DESC"
        ") t"
    ) or []


@router.post("/{booking_id}/cancel", response_model=BookingResponse)
@router.delete("/{booking_id}", response_model=BookingResponse)
def cancel_booking(booking_id: int, current_user: dict = Depends(get_current_user)):
    booking = booking_json(booking_id)
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    if str(current_user.get("role", "")).lower() != "admin" and booking["user_id"] != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="You can only cancel your own bookings")
    if booking["status"] != "confirmed":
        raise HTTPException(status_code=400, detail="Booking has already been cancelled")

    event = query_one(
        "SELECT row_to_json(t) FROM ("
        "SELECT event_id, event_date FROM events "
        f"WHERE event_id = {booking['event_id']}"
        ") t"
    )
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    event_date = datetime.fromisoformat(str(event["event_date"]).replace("Z", "+00:00"))
    if event_date.tzinfo:
        event_date = event_date.replace(tzinfo=None)
    if event_date <= datetime.now():
        raise HTTPException(status_code=400, detail="Cancellation closed because the event has started")

    cancelled = query_one(
        "WITH cancelled_booking AS ("
        "UPDATE bookings SET status = 'cancelled' "
        f"WHERE booking_id = {booking_id} AND status = 'confirmed' "
        "RETURNING booking_id, user_id, event_id, tickets, ticket_price, "
        "total_price, booking_date, status"
        "), returned_seats AS ("
        "UPDATE events e SET seats_available = e.seats_available + cb.tickets "
        "FROM cancelled_booking cb "
        "WHERE e.event_id = cb.event_id "
        "RETURNING e.event_id"
        ") SELECT row_to_json(t) FROM cancelled_booking t"
    )
    if not cancelled:
        raise HTTPException(status_code=400, detail="Booking has already been cancelled")
    return cancelled
