from sqlalchemy import Column, Integer, String, Date, Text, DateTime, JSON
from sqlalchemy.sql import func
from app.database.connection import Base

class Interaction(Base):
    __tablename__ = "interactions"

    id = Column(Integer, primary_key=True, index=True)
    doctor_name = Column(String, index=True, nullable=False)
    hospital = Column(String, index=True, nullable=False)
    specialization = Column(String, nullable=False)
    interaction_date = Column(Date, nullable=False)
    interaction_type = Column(String, nullable=False) # e.g. In-person, Virtual, Email, Phone
    products = Column(JSON, nullable=False, default=[]) # List of products discussed
    summary = Column(Text, nullable=False)
    notes = Column(Text, nullable=True)
    outcome = Column(Text, nullable=False)
    sentiment = Column(String, nullable=False) # Positive, Neutral, Negative
    follow_up_date = Column(Date, nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
