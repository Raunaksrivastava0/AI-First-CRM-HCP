from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import date, timedelta
from typing import List
from app.database.connection import get_db
from app.models.interaction import Interaction
from app.schemas.interaction import FollowupItem

router = APIRouter(prefix="/api/followups", tags=["Follow-ups"])

@router.get("", response_model=List[FollowupItem])
def get_followups(db: Session = Depends(get_db)):
    """
    Retrieves all interactions with approaching or overdue follow-up dates 
    and classifies priority (Critical, High, Medium, Low).
    """
    today = date.today()
    # Fetch follow-ups scheduled for today, upcoming 14 days, or past due
    upcoming_limit = today + timedelta(days=14)
    
    try:
        interactions = db.query(Interaction).filter(
            Interaction.follow_up_date.isnot(None)
        ).order_by(Interaction.follow_up_date.asc()).all()
        
        followups = []
        for r in interactions:
            # Skip if follow-up date is far in the future
            if r.follow_up_date > upcoming_limit:
                continue
                
            days_left = (r.follow_up_date - today).days
            
            # Priority logic
            if days_left < 0:
                priority = "Critical"
                reason = f"Overdue by {-days_left} days. Doctor was discussing: {', '.join(r.products or [])}."
            elif days_left <= 2:
                priority = "High"
                reason = f"Due in {days_left} days. Follow up on requested information."
            elif days_left <= 5:
                priority = "Medium"
                reason = f"Due in {days_left} days. Check on doctor's interest."
            else:
                priority = "Low"
                reason = f"Scheduled follow-up in {days_left} days."
                
            followups.append(FollowupItem(
                id=r.id,
                doctor_name=r.doctor_name,
                hospital=r.hospital,
                follow_up_date=r.follow_up_date,
                priority=priority,
                reason=reason
            ))
            
        return followups
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database query failed: {str(e)}")
