from sqlalchemy import Column, DateTime, ForeignKey, Integer, Numeric, String, text
from sqlalchemy.orm import relationship

from app.database import Base


class Booking(Base):
    __tablename__ = "bookings"

    booking_id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    event_id = Column(Integer, ForeignKey("events.event_id"), nullable=False)
    tickets = Column(Integer, nullable=False)
    ticket_price = Column(Numeric(10, 2), nullable=False)
    total_price = Column(Numeric(10, 2), nullable=False)
    booking_date = Column(DateTime, server_default=text("CURRENT_TIMESTAMP"))
    status = Column(String, server_default=text("'confirmed'"))

    user = relationship("User", back_populates="bookings")
    event = relationship("Event", back_populates="bookings")
