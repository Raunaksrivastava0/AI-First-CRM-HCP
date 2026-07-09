from fastapi import APIRouter, Header, HTTPException
from typing import Optional, Dict, Any, List
from app.schemas.interaction import AgentRequest, AgentResponse, ChatMessage, ExtractionResult
from app.langgraph.graph import agent_workflow, AgentState
from app.config.settings import settings

router = APIRouter(prefix="/api/agent", tags=["LangGraph Agent"])

@router.post("", response_model=AgentResponse)
async def run_agent_workflow(payload: AgentRequest, x_groq_api_key: Optional[str] = Header(None)):
    """
    Executes the multi-node LangGraph workflow (Intent Detection, Agent Decision, 
    Tool Selection/Execution, LLM Response) to answer queries or run operations 
    using the available database tools.
    """
    # Overwrite the settings temporarily if API key is in the header
    original_key = settings.GROQ_API_KEY
    if x_groq_api_key:
        settings.GROQ_API_KEY = x_groq_api_key

    # Format history for state dict
    formatted_history = []
    if payload.history:
        for m in payload.history:
            formatted_history.append({"role": m.sender, "content": m.text})

    # Prepare LangGraph state input
    state_input: AgentState = {
        "message": payload.message,
        "history": formatted_history,
        "intent": "",
        "tool_name": None,
        "tool_args": {},
        "tool_output": None,
        "extracted_data": None,
        "response": "",
        "session_id": payload.session_id
    }

    try:
        # Run graph workflow
        result = await agent_workflow.ainvoke(state_input)
        
        # Build updated chat history
        updated_history = list(payload.history or [])
        updated_history.append(ChatMessage(sender="user", text=payload.message))
        updated_history.append(ChatMessage(sender="ai", text=result.get("response", "")))
        
        extracted = None
        if result.get("extracted_data"):
            extracted = ExtractionResult(**result["extracted_data"])
            
        response_payload = AgentResponse(
            response=result.get("response", ""),
            session_id=payload.session_id,
            history=updated_history,
            extracted_data=extracted,
            tool_triggered=result.get("tool_name")
        )
        
        return response_payload
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Agent workflow failed: {str(e)}")
    finally:
        # Reset API key configuration
        settings.GROQ_API_KEY = original_key
