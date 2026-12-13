from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field


class EventCreate(BaseModel):
    event_code: str = Field(min_length=1, max_length=100)
    event_name: str = Field(min_length=1, max_length=255)
    venue: str = Field(min_length=1, max_length=255)
    category: str = Field(min_length=1, max_length=100)
    event_date: datetime
    ticket_price: Decimal = Field(gt=0, decimal_places=2)
    total_seats: int = Field(ge=1)
    seats_available: int = Field(ge=1)
    description: str = Field(default="An unforgettable live experience.", max_length=4000)
    image_url: str | None = Field(default=None, max_length=2000)
    status: str = Field(default="active", regex="^(active|inactive|cancelled)$")


class EventUpdate(BaseModel):
    event_code: str | None = Field(default=None, min_length=1, max_length=100)
    event_name: str | None = Field(default=None, min_length=1, max_length=255)
    venue: str | None = Field(default=None, min_length=1, max_length=255)
    category: str | None = Field(default=None, min_length=1, max_length=100)
    event_date: datetime | None = None
    ticket_price: Decimal | None = Field(default=None, gt=0, decimal_places=2)
    total_seats: int | None = Field(default=None, ge=1)
    seats_available: int | None = Field(default=None, ge=0)
    description: str | None = Field(default=None, max_length=4000)
    image_url: str | None = Field(default=None, max_length=2000)
    status: str | None = Field(default=None, regex="^(active|inactive|cancelled)$")


class AddSeatsRequest(BaseModel):
    seats: int = Field(gt=0)


class SeatAddRequest(BaseModel):
    event_id: int = Field(gt=0)
    seats: int = Field(gt=0)


class EventResponse(BaseModel):
    event_id: int
    event_code: str
    event_name: str
    venue: str
    category: str
    event_date: datetime
    ticket_price: Decimal
    total_seats: int
    seats_available: int
    created_at: datetime | None = None
    description: str | None = None
    image_url: str | None = None
    status: str = "active"
    updated_at: datetime | None = None

    class Config:
        orm_mode = True
