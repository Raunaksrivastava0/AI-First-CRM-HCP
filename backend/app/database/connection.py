from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from app.config.settings import settings

# If using SQLite, we need connect_args for multithreading
connect_args = {}
if settings.DATABASE_URL.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

try:
    engine = create_engine(settings.DATABASE_URL, connect_args=connect_args)
    # Quick connectivity check
    with engine.connect() as conn:
        pass
except Exception as e:
    # If connection fails (e.g. Postgres is not running), fallback to SQLite automatically
    print(f"Database connection failed: {e}. Falling back to SQLite.")
    fallback_url = "sqlite:///./hcp_interactions.db"
    engine = create_engine(fallback_url, connect_args={"check_same_thread": False})

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
