from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload
from typing import List

from app import models, schemas
from app.database import get_db
from app.auth import get_current_user

router = APIRouter(prefix="/anomalies", tags=["Anomalies"])

@router.get("", response_model=List[schemas.AnomalyOut])
def get_anomalies(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Retrieve anomalies with nested transactions
    return db.query(models.Anomaly).options(
        joinedload(models.Anomaly.transaction)
    ).filter(
        models.Anomaly.user_id == current_user.id
    ).order_by(models.Anomaly.risk_score.desc()).all()
