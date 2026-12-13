from sqlalchemy import Column, DateTime, Integer, Numeric, String, text
from sqlalchemy.orm import relationship

from app.database import Base


class Event(Base):
    __tablename__ = "events"

    event_id = Column(Integer, primary_key=True)
    event_code = Column(String, nullable=False, unique=True)
    event_name = Column(String, nullable=False)
    venue = Column(String, nullable=False)
    category = Column(String, nullable=False)
    event_date = Column(DateTime, nullable=False)
    ticket_price = Column(Numeric(10, 2), nullable=False)
    total_seats = Column(Integer, nullable=False)
    seats_available = Column(Integer, nullable=False)
    created_at = Column(DateTime, server_default=text("CURRENT_TIMESTAMP"))

    bookings = relationship("Booking", back_populates="event")
