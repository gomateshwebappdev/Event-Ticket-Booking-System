from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field


class BookingCreate(BaseModel):
    event_id: int = Field(gt=0)
    tickets: int = Field(gt=0)


class BookingResponse(BaseModel):
    booking_id: int
    user_id: int
    event_id: int
    tickets: int
    ticket_price: Decimal
    total_price: Decimal
    booking_date: datetime | None = None
    status: str
    user_name: str | None = None
    user_email: str | None = None
    event_name: str | None = None

    class Config:
        orm_mode = True
