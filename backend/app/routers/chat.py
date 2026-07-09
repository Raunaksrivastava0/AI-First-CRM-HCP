from fastapi import APIRouter, Header, HTTPException
from typing import Optional
from app.schemas.interaction import ChatRequest, ChatResponse, ExtractionResult
from app.services.llm_service import LLMService

router = APIRouter(prefix="/api/chat", tags=["Chat & Extraction"])

@router.post("", response_model=ChatResponse)
async def process_chat_extraction(payload: ChatRequest, x_groq_api_key: Optional[str] = Header(None)):
    """
    Parses conversational dialogue from a medical rep and returns 
    the extracted structured entities (Doctor name, Hospital, Products, etc.) 
    as a JSON response.
    """
    if not payload.message:
        raise HTTPException(status_code=400, detail="Message content cannot be empty")
        
    try:
        # Use custom API key from headers if provided
        api_key = x_groq_api_key if x_groq_api_key else None
        
        extracted = await LLMService.extract_interaction(payload.message, api_key=api_key)
        
        # Format return message to the user
        doc = extracted.get("doctor_name", "the doctor")
        hosp = extracted.get("hospital", "the hospital")
        msg = f"I've successfully parsed your meeting notes with {doc} at {hosp}. Below is the structured analysis. Please verify and save."
        
        return ChatResponse(
            message=msg,
            extracted_data=ExtractionResult(**extracted),
            raw_extraction=extracted
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"LLM extraction error: {str(e)}")
