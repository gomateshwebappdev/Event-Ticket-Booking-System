from sqlalchemy import Column, DateTime, Integer, String, text
from sqlalchemy.orm import relationship

from app.database import Base


class User(Base):
    __tablename__ = "users"

    user_id = Column(Integer, primary_key=True)
    full_name = Column(String, nullable=False)
    email = Column(String, nullable=False, unique=True)
    password_hash = Column(String, nullable=False)
    role = Column(String, nullable=False, server_default=text("'user'"))
    created_at = Column(DateTime, server_default=text("CURRENT_TIMESTAMP"))

    bookings = relationship("Booking", back_populates="user")
