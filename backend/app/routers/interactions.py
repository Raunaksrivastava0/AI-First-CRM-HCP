from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from app.database.connection import get_db
from app.models.interaction import Interaction
from app.schemas.interaction import InteractionCreate, InteractionUpdate, InteractionResponse

router = APIRouter(prefix="/api/interactions", tags=["Interactions"])

@router.post("", response_model=InteractionResponse, status_code=status.HTTP_201_CREATED)
def create_interaction(data: InteractionCreate, db: Session = Depends(get_db)):
    print("Received interaction")
    print(data.model_dump())
    print("Saving to database")
    db_interaction = Interaction(
        doctor_name=data.doctor_name,
        hospital=data.hospital,
        specialization=data.specialization,
        interaction_date=data.interaction_date,
        interaction_type=data.interaction_type,
        products=data.products,
        summary=data.summary,
        notes=data.notes,
        outcome=data.outcome,
        sentiment=data.sentiment,
        follow_up_date=data.follow_up_date
    )
    try:
        db.add(db_interaction)
        db.commit()
        db.refresh(db_interaction)
        print("Saved successfully")
        print(db_interaction.id)
        return db_interaction
    except Exception as e:
        db.rollback()
        print(f"Error during save: {e}")
        print("----------------------------\n")
        raise HTTPException(status_code=400, detail=f"Database error: {str(e)}")

@router.get("", response_model=List[InteractionResponse])
def get_interactions(
    doctor_name: Optional[str] = None,
    hospital: Optional[str] = None,
    specialization: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db)
):
    query = db.query(Interaction)
    
    if doctor_name:
        query = query.filter(Interaction.doctor_name.ilike(f"%{doctor_name}%"))
    if hospital:
        query = query.filter(Interaction.hospital.ilike(f"%{hospital}%"))
    if specialization:
        query = query.filter(Interaction.specialization.ilike(f"%{specialization}%"))
        
    return query.order_by(Interaction.interaction_date.desc()).offset(skip).limit(limit).all()

@router.put("/{id}", response_model=InteractionResponse)
def update_interaction(id: int, data: InteractionUpdate, db: Session = Depends(get_db)):
    db_interaction = db.query(Interaction).filter(Interaction.id == id).first()
    if not db_interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")
        
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_interaction, key, value)
        
    try:
        db.commit()
        db.refresh(db_interaction)
        return db_interaction
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=f"Database error: {str(e)}")

@router.delete("/{id}", status_code=status.HTTP_200_OK)
def delete_interaction(id: int, db: Session = Depends(get_db)):
    db_interaction = db.query(Interaction).filter(Interaction.id == id).first()
    if not db_interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")
        
    try:
        db.delete(db_interaction)
        db.commit()
        return {"status": "success", "message": f"Deleted interaction {id}"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=f"Database error: {str(e)}")
