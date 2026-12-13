from datetime import datetime, timedelta, timezone
from pathlib import Path
from shutil import copyfileobj
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.auth import require_admin
from app.database import query_json, query_one, run_sql, sql_string
from app.schemas.event import (
    AddSeatsRequest,
    SeatAddRequest,
    EventCreate,
    EventResponse,
    EventUpdate,
)

router = APIRouter(prefix="/api/events", tags=["Events"])

IST = timezone(timedelta(hours=5, minutes=30))
UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


def to_naive_local(value: datetime) -> datetime:
    """Return a naive datetime in Indian Standard Time.

    The frontend may send timezone-aware values (e.g. ending in "Z"). Comparing those
    with datetime.now() raised "can't compare offset-naive and offset-aware datetimes",
    which produced a 500 error and surfaced in the browser as "Unable to connect".
    """
    if value.tzinfo is not None:
        value = value.astimezone(IST).replace(tzinfo=None)
    return value


def current_local_time() -> datetime:
    return datetime.now(IST).replace(tzinfo=None)


def event_json(event_id: int):
    return query_one(
        "SELECT row_to_json(t) FROM ("
        "SELECT event_id, event_code, event_name, venue, category, event_date, "
        "ticket_price, total_seats, seats_available, created_at, "
        "COALESCE(description, '') AS description, "
        "COALESCE(image_url, '') AS image_url, "
        "COALESCE(status, 'active') AS status, updated_at "
        "FROM events "
        f"WHERE event_id = {int(event_id)}"
        ") t"
    )


@router.get("/", response_model=list[EventResponse])
def get_events(search: str | None = None, category: str | None = None, sort: str = "soonest"):
    conditions = []
    if search:
        term = search.strip().replace("'", "''")
        conditions.append(
            "(event_name ILIKE " + sql_string(f"%{term}%")
            + " OR venue ILIKE " + sql_string(f"%{term}%")
            + " OR category ILIKE " + sql_string(f"%{term}%") + ")"
        )
    if category:
        conditions.append("category ILIKE " + sql_string(category.strip()))

    where = " WHERE " + " AND ".join(conditions) if conditions else ""
    order = "ticket_price ASC" if sort == "price-low" else "ticket_price DESC" if sort == "price-high" else "event_date ASC"
    return query_json(
        "SELECT COALESCE(json_agg(row_to_json(t)), '[]'::json) FROM ("
        "SELECT event_id, event_code, event_name, venue, category, event_date, "
        "ticket_price, total_seats, seats_available, created_at, "
        "COALESCE(description, '') AS description, "
        "COALESCE(image_url, '') AS image_url, "
        "COALESCE(status, 'active') AS status, updated_at FROM events"
        f"{where} ORDER BY {order}"
        ") t"
    ) or []


@router.get("/upcoming", response_model=list[EventResponse])
def get_upcoming_events():
    return query_json(
        "SELECT COALESCE(json_agg(row_to_json(t)), '[]'::json) FROM ("
        "SELECT event_id, event_code, event_name, venue, category, event_date, "
        "ticket_price, total_seats, seats_available, created_at, "
        "COALESCE(description, '') AS description, "
        "COALESCE(image_url, '') AS image_url, "
        "COALESCE(status, 'active') AS status, updated_at FROM events "
        "WHERE event_date > CURRENT_TIMESTAMP AND seats_available > 0 "
        "ORDER BY event_date ASC"
        ") t"
    ) or []


@router.get("/{event_id}", response_model=EventResponse)
def get_event(event_id: int):
    event = event_json(event_id)
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    return event


@router.post("/admin/events/upload-image")
def upload_event_image(
    file: UploadFile = File(...),
    _admin: dict = Depends(require_admin),
):
    if file.content_type not in ("image/jpeg", "image/png", "image/webp", "image/gif"):
        raise HTTPException(status_code=400, detail="Only JPEG, PNG, WebP, and GIF images are allowed")

    extension = {
        "image/jpeg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp",
        "image/gif": ".gif",
    }[file.content_type]
    filename = f"{uuid4().hex}{extension}"
    destination = UPLOAD_DIR / filename

    try:
        with destination.open("wb") as output:
            copyfileobj(file.file, output)
        if destination.stat().st_size > 5 * 1024 * 1024:
            destination.unlink(missing_ok=True)
            raise HTTPException(status_code=400, detail="Image must be 5 MB or smaller")
    except HTTPException:
        raise
    except Exception as exc:
        destination.unlink(missing_ok=True)
        raise HTTPException(status_code=500, detail="Image upload failed") from exc
    finally:
        file.file.close()

    return {"image_url": f"/uploads/{filename}"}


@router.post("/", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
@router.post("/admin/events/", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
def create_event(payload: EventCreate, _admin: dict = Depends(require_admin)):
    code = payload.event_code.strip().upper()
    existing = query_one(
        "SELECT row_to_json(t) FROM (SELECT event_id FROM events "
        f"WHERE event_code = {sql_string(code)}) t"
    )
    if existing:
        raise HTTPException(status_code=400, detail="Event code already exists")
    event_date = to_naive_local(payload.event_date)
    if event_date <= current_local_time():
        raise HTTPException(status_code=400, detail="Event date and time must be in the future")
    if payload.seats_available > payload.total_seats:
        raise HTTPException(status_code=400, detail="Seats available cannot exceed total seats")

    event = query_one(
        "WITH inserted AS ("
        "INSERT INTO events (event_code, event_name, venue, category, event_date, "
        "ticket_price, total_seats, seats_available, description, image_url, status) VALUES ("
        f"{sql_string(code)}, {sql_string(payload.event_name.strip())}, "
        f"{sql_string(payload.venue.strip())}, {sql_string(payload.category.strip())}, "
        f"{sql_string(event_date.isoformat())}::timestamp, "
        f"{payload.ticket_price}, {payload.total_seats}, {payload.seats_available}, "
        f"{sql_string(payload.description.strip())}, "
        f"{sql_string(payload.image_url.strip()) if payload.image_url else 'NULL'}, "
        f"{sql_string(payload.status)}"
        ") RETURNING *"
        ") SELECT row_to_json(t) FROM ("
        "SELECT event_id, event_code, event_name, venue, category, event_date, "
        "ticket_price, total_seats, seats_available, created_at, "
        "COALESCE(description, '') AS description, "
        "COALESCE(image_url, '') AS image_url, "
        "COALESCE(status, 'active') AS status, updated_at FROM inserted"
        ") t"
    )
    return event


@router.put("/{event_id}", response_model=EventResponse)
@router.put("/admin/events/{event_id}", response_model=EventResponse)
def update_event(event_id: int, payload: EventUpdate, _admin: dict = Depends(require_admin)):
    event = event_json(event_id)
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    changes = payload.dict(exclude_unset=True)
    if "event_code" in changes:
        code = changes["event_code"].strip().upper()
        existing = query_one(
            "SELECT row_to_json(t) FROM (SELECT event_id FROM events "
            f"WHERE event_code = {sql_string(code)} AND event_id <> {event_id}) t"
        )
        if existing:
            raise HTTPException(status_code=400, detail="Event code already exists")
        changes["event_code"] = code
    if "event_date" in changes:
        changes["event_date"] = to_naive_local(changes["event_date"])
        if changes["event_date"] <= current_local_time():
            raise HTTPException(status_code=400, detail="Event date and time must be in the future")

    total_seats = changes.get("total_seats", event["total_seats"])
    seats_available = changes.get("seats_available", event["seats_available"])
    if seats_available > total_seats:
        raise HTTPException(status_code=400, detail="Seats available cannot exceed total seats")

    field_map = {
        "event_code": "event_code",
        "event_name": "event_name",
        "venue": "venue",
        "category": "category",
        "event_date": "event_date",
        "ticket_price": "ticket_price",
        "total_seats": "total_seats",
        "seats_available": "seats_available",
        "description": "description",
        "image_url": "image_url",
        "status": "status",
    }
    assignments = []
    for field, value in changes.items():
        if field == "event_date":
            assignments.append(f"event_date = {sql_string(value.isoformat())}::timestamp")
        elif isinstance(value, str):
            assignments.append(f"{field_map[field]} = {sql_string(value.strip())}")
        else:
            assignments.append(f"{field_map[field]} = {value}")
    if not assignments:
        return event
    assignments.append("updated_at = CURRENT_TIMESTAMP")

    updated = query_one(
        "WITH updated AS ("
        f"UPDATE events SET {', '.join(assignments)} WHERE event_id = {event_id} "
        "RETURNING event_id"
        ") SELECT row_to_json(t) FROM (SELECT event_id FROM updated) t"
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Event not found")
    return event_json(event_id)


@router.post("/{event_id}/seats", response_model=EventResponse)
def add_seats(event_id: int, payload: AddSeatsRequest, _admin: dict = Depends(require_admin)):
    event = event_json(event_id)
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    if event.get("status") not in ("active", None):
        raise HTTPException(status_code=400, detail="Cannot add seats to an inactive or cancelled event")
    run_sql(
        "UPDATE events "
        f"SET total_seats = total_seats + {payload.seats}, "
        f"seats_available = seats_available + {payload.seats} "
        " , updated_at = CURRENT_TIMESTAMP "
        f"WHERE event_id = {event_id}"
    )
    return event_json(event_id)


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
@router.delete("/admin/events/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(event_id: int, _admin: dict = Depends(require_admin)):
    event = event_json(event_id)
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    run_sql(
        "WITH active_bookings AS ("
        "SELECT booking_id, tickets FROM bookings "
        f"WHERE event_id = {event_id} AND status = 'confirmed'"
        "), cancelled_bookings AS ("
        "UPDATE bookings b SET status = 'cancelled' "
        "FROM active_bookings ab "
        "WHERE b.booking_id = ab.booking_id "
        "RETURNING b.booking_id"
        ") DELETE FROM events WHERE event_id = " + str(event_id)
    )


@router.post("/{event_id}/cancel", status_code=status.HTTP_204_NO_CONTENT)
def cancel_event(event_id: int, _admin: dict = Depends(require_admin)):
    event = event_json(event_id)
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    run_sql(
        "WITH active_bookings AS ("
        "SELECT booking_id, tickets FROM bookings "
        f"WHERE event_id = {event_id} AND status = 'confirmed'"
        "), cancelled_bookings AS ("
        "UPDATE bookings b SET status = 'cancelled' "
        "FROM active_bookings ab "
        "WHERE b.booking_id = ab.booking_id "
        "RETURNING b.booking_id"
        "), returned AS ("
        "UPDATE events e SET seats_available = e.seats_available + COALESCE(("
        "SELECT SUM(tickets) FROM active_bookings"
        "), 0) "
        f"WHERE e.event_id={event_id} "
        "RETURNING e.event_id"
        ") UPDATE events SET status='cancelled', updated_at=CURRENT_TIMESTAMP "
        f"WHERE event_id={event_id}"
    )


@router.get("/admin/seats/", response_model=list[dict])
@router.get("/seats/", response_model=list[dict])
def get_seat_inventory(_admin: dict = Depends(require_admin)):
    rows = query_json(
        "SELECT COALESCE(json_agg(row_to_json(t)), '[]'::json) FROM ("
        "SELECT e.event_id, e.event_name, e.total_seats, e.seats_available, "
        "GREATEST(e.total_seats - e.seats_available, 0) AS booked_seats, "
        "CASE WHEN e.total_seats > 0 "
        "THEN ROUND(((e.total_seats - e.seats_available)::numeric / e.total_seats::numeric) * 100, 2) "
        "ELSE 0 END AS occupancy_percentage, "
        "COALESCE(e.updated_at, e.created_at) AS last_updated, "
        "COALESCE(e.status, 'active') AS status "
        "FROM events e ORDER BY e.event_date ASC"
        ") t"
    ) or []
    return rows


@router.get("/admin/seats/{event_id}", response_model=dict)
@router.get("/seats/{event_id}", response_model=dict)
def get_event_seat_inventory(event_id: int, _admin: dict = Depends(require_admin)):
    row = query_one(
        "SELECT row_to_json(t) FROM ("
        "SELECT e.event_id, e.event_name, e.total_seats, e.seats_available, "
        "GREATEST(e.total_seats - e.seats_available, 0) AS booked_seats, "
        "CASE WHEN e.total_seats > 0 "
        "THEN ROUND(((e.total_seats - e.seats_available)::numeric / e.total_seats::numeric) * 100, 2) "
        "ELSE 0 END AS occupancy_percentage, "
        "COALESCE(e.updated_at, e.created_at) AS last_updated, "
        "COALESCE(e.status, 'active') AS status "
        "FROM events e WHERE e.event_id = " + str(event_id) +
        ") t"
    )
    if not row:
        raise HTTPException(status_code=404, detail="Event not found")
    return row


@router.post("/admin/seats/add", response_model=EventResponse)
def add_seats_admin_alias(payload: SeatAddRequest, _admin: dict = Depends(require_admin)):
    return add_seats(payload.event_id, AddSeatsRequest(seats=payload.seats), _admin)


seat_router = APIRouter(prefix="/api/admin/seats", tags=["Seat Management"])


@seat_router.get("/", response_model=list[dict])
def get_admin_seat_inventory(_admin: dict = Depends(require_admin)):
    rows = query_json(
        "SELECT COALESCE(json_agg(row_to_json(t)), '[]'::json) FROM ("
        "SELECT e.event_id, e.event_name, e.total_seats, e.seats_available, "
        "GREATEST(e.total_seats - e.seats_available, 0) AS booked_seats, "
        "CASE WHEN e.total_seats > 0 "
        "THEN ROUND(((e.total_seats - e.seats_available)::numeric / e.total_seats::numeric) * 100, 2) "
        "ELSE 0 END AS occupancy_percentage, "
        "COALESCE(e.updated_at, e.created_at) AS last_updated, "
        "COALESCE(e.status, 'active') AS status "
        "FROM events e ORDER BY e.event_date ASC"
        ") t"
    ) or []
    return rows


@seat_router.get("/{event_id}", response_model=dict)
def get_admin_event_seat_inventory(event_id: int, _admin: dict = Depends(require_admin)):
    row = query_one(
        "SELECT row_to_json(t) FROM ("
        "SELECT e.event_id, e.event_name, e.total_seats, e.seats_available, "
        "GREATEST(e.total_seats - e.seats_available, 0) AS booked_seats, "
        "CASE WHEN e.total_seats > 0 "
        "THEN ROUND(((e.total_seats - e.seats_available)::numeric / e.total_seats::numeric) * 100, 2) "
        "ELSE 0 END AS occupancy_percentage, "
        "COALESCE(e.updated_at, e.created_at) AS last_updated, "
        "COALESCE(e.status, 'active') AS status "
        "FROM events e WHERE e.event_id = " + str(event_id) +
        ") t"
    )
    if not row:
        raise HTTPException(status_code=404, detail="Event not found")
    return row


@seat_router.post("/add", response_model=EventResponse)
def add_admin_seats(payload: SeatAddRequest, _admin: dict = Depends(require_admin)):
    return add_seats(payload.event_id, AddSeatsRequest(seats=payload.seats), _admin)


admin_event_router = APIRouter(prefix="/api/admin/events", tags=["Admin Events"])


@admin_event_router.get("/", response_model=list[EventResponse])
def admin_get_events(search: str | None = None, category: str | None = None,
                     sort: str = "soonest", _admin: dict = Depends(require_admin)):
    return get_events(search, category, sort)


@admin_event_router.post("/", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
def admin_create_event(payload: EventCreate, _admin: dict = Depends(require_admin)):
    return create_event(payload, _admin)


@admin_event_router.put("/{event_id}", response_model=EventResponse)
def admin_update_event(event_id: int, payload: EventUpdate, _admin: dict = Depends(require_admin)):
    return update_event(event_id, payload, _admin)


@admin_event_router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_event(event_id: int, _admin: dict = Depends(require_admin)):
    return delete_event(event_id, _admin)
