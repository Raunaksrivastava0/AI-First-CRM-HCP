from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import json
from app.database.connection import get_db
from app.models.interaction import Interaction
from app.schemas.interaction import DoctorInsight, SentimentTrend
from app.tools.interaction_tools import doctor_insights_tool

router = APIRouter(prefix="/api/insights", tags=["Doctor Insights"])

@router.get("/{doctor}", response_model=DoctorInsight)
def get_doctor_insights(doctor: str, db: Session = Depends(get_db)):
    """
    Computes analytical insights for a given HCP based on past logged interactions, 
    including product frequency, sentiment trends, and next actions.
    """
    # Query interactions for the specific doctor
    interactions = db.query(Interaction).filter(
        Interaction.doctor_name.ilike(f"%{doctor}%")
    ).order_by(Interaction.interaction_date.asc()).all()
    
    if not interactions:
        raise HTTPException(
            status_code=404, 
            detail=f"No previous interactions found for Doctor '{doctor}'."
        )
        
    try:
        # We can call the helper tool function directly and parse the output
        tool_output_str = doctor_insights_tool(doctor)
        tool_output = json.loads(tool_output_str)
        
        if tool_output.get("status") == "error":
            raise HTTPException(status_code=500, detail=tool_output.get("message"))
            
        trends = []
        for trend in tool_output.get("sentiment_trend", []):
            # Parse date string
            from datetime import datetime
            dt = datetime.strptime(trend["date"], "%Y-%m-%d").date()
            trends.append(SentimentTrend(date=dt, sentiment=trend["sentiment"]))
            
        return DoctorInsight(
            doctor_name=tool_output["doctor_name"],
            summary=tool_output["summary"],
            sentiment_trend=trends,
            overall_sentiment=tool_output["overall_sentiment"],
            frequently_discussed_products=tool_output["frequently_discussed_products"],
            common_objections=tool_output["common_objections"],
            next_recommended_action=tool_output["next_recommended_action"]
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate insights: {str(e)}")
