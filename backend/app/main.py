from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy.sql import text
from typing import Dict, Any

from app.database.connection import engine, Base, get_db
from app.config.settings import settings
from app.routers import interactions, chat, agent, followups, insights
from app.langgraph.graph import HAS_LANGGRAPH

# Create tables in the database (runs on startup)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.APP_NAME,
    description="SaaS portal for Medical Representatives to log HCP interactions.",
    version="1.0.0"
)

# Enable CORS for frontend development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify frontend origin
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(interactions.router)
app.include_router(chat.router)
app.include_router(agent.router)
app.include_router(followups.router)
app.include_router(insights.router)

@app.get("/")
def read_root():
    return {"message": f"Welcome to {settings.APP_NAME} API. Access /docs for API documentation."}

@app.get("/api/health")
def health_check(db: Session = Depends(get_db)):
    """
    Returns connection and configuration status for the database, Groq, 
    and LangGraph. Used by the UI Settings page to show system health.
    """
    # 1. Check Database connection
    db_status = "Connected"
    db_error = None
    try:
        db.execute(text("SELECT 1"))
    except Exception as e:
        db_status = "Error"
        db_error = str(e)
        
    # 2. Check Groq API Key
    groq_configured = bool(settings.GROQ_API_KEY)
    
    # 3. Check LangGraph Status
    langgraph_status = "Available (Native)" if HAS_LANGGRAPH else "Available (Fallback Mode)"
    
    # 4. Check LLM connection / model configurations
    llm_status = "Ready" if groq_configured else "Running (Mock Demo Mode)"

    return {
        "database": {
            "status": db_status,
            "url_type": "sqlite" if settings.DATABASE_URL.startswith("sqlite") else "postgresql",
            "error": db_error
        },
        "groq": {
            "configured": groq_configured,
            "primary_model": settings.PRIMARY_MODEL,
            "secondary_model": settings.SECONDARY_MODEL
        },
        "langgraph": {
            "status": "Healthy",
            "implementation": langgraph_status
        },
        "llm": {
            "status": llm_status
        }
    }
