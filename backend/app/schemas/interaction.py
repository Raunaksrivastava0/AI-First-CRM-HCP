from pydantic import BaseModel, Field
from datetime import date, datetime
from typing import List, Optional, Any

class InteractionBase(BaseModel):
    doctor_name: str = Field(..., min_length=1, description="Name of the HCP")
    hospital: str = Field(..., min_length=1, description="Hospital or Clinic name")
    specialization: str = Field(..., min_length=1, description="Medical specialization of the HCP")
    interaction_date: date = Field(..., description="Date of the meeting")
    interaction_type: str = Field(..., description="Type of meeting (e.g. In-person, Virtual)")
    products: List[str] = Field(default=[], description="List of products discussed")
    summary: str = Field(..., description="Brief summary of the meeting")
    notes: Optional[str] = Field(None, description="Detailed notes of the conversation")
    outcome: str = Field(..., description="Outcome of the meeting")
    sentiment: str = Field("Neutral", description="Sentiment of the interaction (Positive, Neutral, Negative)")
    follow_up_date: Optional[date] = Field(None, description="Scheduled follow-up date")

class InteractionCreate(InteractionBase):
    pass

class InteractionUpdate(BaseModel):
    doctor_name: Optional[str] = None
    hospital: Optional[str] = None
    specialization: Optional[str] = None
    interaction_date: Optional[date] = None
    interaction_type: Optional[str] = None
    products: Optional[List[str]] = None
    summary: Optional[str] = None
    notes: Optional[str] = None
    outcome: Optional[str] = None
    sentiment: Optional[str] = None
    follow_up_date: Optional[date] = None

class InteractionResponse(InteractionBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# Chat & Extraction
class ChatMessage(BaseModel):
    sender: str  # "user" or "ai"
    text: str
    timestamp: datetime = Field(default_factory=datetime.now)

class ExtractionResult(BaseModel):
    doctor_name: Optional[str] = None
    hospital: Optional[str] = None
    specialization: Optional[str] = None
    interaction_type: Optional[str] = None
    interaction_date: Optional[str] = None
    interaction_time: Optional[str] = None
    attendees: Optional[List[str]] = None
    products_discussed: Optional[List[str]] = None
    topics_discussed: Optional[str] = None
    materials_shared: Optional[List[str]] = None
    samples_distributed: Optional[List[str]] = None
    doctor_sentiment: Optional[str] = None  # Positive | Neutral | Negative
    outcome: Optional[str] = None
    follow_up_actions: Optional[str] = None
    follow_up_date: Optional[str] = None
    interaction_summary: Optional[str] = None

class ChatRequest(BaseModel):
    message: str
    history: List[ChatMessage] = []

class ChatResponse(BaseModel):
    message: str
    extracted_data: Optional[ExtractionResult] = None
    raw_extraction: Optional[dict] = None

# Agent Endpoint
class AgentRequest(BaseModel):
    message: str
    session_id: str
    history: Optional[List[ChatMessage]] = []

class AgentResponse(BaseModel):
    response: str
    session_id: str
    history: List[ChatMessage]
    extracted_data: Optional[ExtractionResult] = None
    tool_triggered: Optional[str] = None

# Insights & Follow-ups
class FollowupItem(BaseModel):
    id: int
    doctor_name: str
    hospital: str
    follow_up_date: date
    priority: str  # High, Medium, Low
    reason: str

class SentimentTrend(BaseModel):
    date: date
    sentiment: str

class DoctorInsight(BaseModel):
    doctor_name: str
    summary: str
    sentiment_trend: List[SentimentTrend]
    overall_sentiment: str
    frequently_discussed_products: List[str]
    common_objections: List[str]
    next_recommended_action: str
