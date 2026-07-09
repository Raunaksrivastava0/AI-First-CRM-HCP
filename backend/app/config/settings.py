import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # App Settings
    APP_NAME: str = "HCP Interaction Portal"
    
    # Database Settings
    # Default is a local SQLite database for easy development and fallback.
    # Can be overridden by setting the DATABASE_URL environment variable.
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./hcp_interactions.db")
    
    # LLM & AI Settings (Groq)
    GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "")
    PRIMARY_MODEL: str = os.getenv("PRIMARY_MODEL", "llama-3.3-70b-versatile")
    SECONDARY_MODEL: str = os.getenv("SECONDARY_MODEL", "llama-3.1-8b-instant")
    
    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
