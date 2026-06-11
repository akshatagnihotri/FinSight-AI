from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List

from app import models, schemas
from app.database import get_db
from app.auth import get_current_user
from app.services.advisor import generate_insights_for_user

router = APIRouter(prefix="/insights", tags=["AI Insights"])

@router.get("", response_model=List[schemas.InsightOut])
def get_insights(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    insights = db.query(models.Insight).filter(
        models.Insight.user_id == current_user.id
    ).order_by(models.Insight.id.desc()).all()
    
    # If no insights generated yet, generate them dynamically
    if not insights:
        insights = generate_insights_for_user(db, current_user.id)
        
    return insights
