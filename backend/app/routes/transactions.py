from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status, Query
from sqlalchemy.orm import Session
from datetime import date
from typing import Optional, List

from app import models, schemas
from app.database import get_db
from app.auth import get_current_user
from app.services.parser import parse_bank_statement_csv
from app.services.categorizer import categorize_transaction
from app.services.ml_service import detect_anomalies, generate_forecasts
from app.services.advisor import generate_insights_for_user

router = APIRouter(prefix="/transactions", tags=["Transactions"])

def run_analytical_pipeline(db: Session, user_id: int):
    """
    Utility that runs the complete analytical pipeline for the user:
    1. Anomaly detection (and saving to anomalies table + updating transactions)
    2. Expense forecasting
    3. AI advisor insights
    """
    user_txns = db.query(models.Transaction).filter(models.Transaction.user_id == user_id).all()
    if not user_txns:
        return
        
    # A. Anomaly Detection
    # Clear old anomalies
    db.query(models.Anomaly).filter(models.Anomaly.user_id == user_id).delete()
    # Reset anomaly columns in transactions
    for t in user_txns:
        t.is_anomaly = False
        t.anomaly_score = 0.0
        t.anomaly_reason = None
        
    detected = detect_anomalies(user_txns)
    for det in detected:
        # Create Anomaly record
        db_anomaly = models.Anomaly(
            transaction_id=det["transaction_id"],
            user_id=user_id,
            risk_score=det["risk_score"],
            reason=det["reason"]
        )
        db.add(db_anomaly)
        
        # Update matching transaction
        t_obj = next((t for t in user_txns if t.id == det["transaction_id"]), None)
        if t_obj:
            t_obj.is_anomaly = True
            t_obj.anomaly_score = det["risk_score"]
            t_obj.anomaly_reason = det["reason"]
            
    db.commit()

    # B. Forecasting
    # Clear old predictions
    db.query(models.Prediction).filter(models.Prediction.user_id == user_id).delete()
    forecasts = generate_forecasts(user_txns)
    for fc in forecasts:
        db_pred = models.Prediction(
            user_id=user_id,
            forecast_date=fc["forecast_date"],
            category=fc["category"],
            predicted_amount=fc["predicted_amount"],
            lower_bound=fc["lower_bound"],
            upper_bound=fc["upper_bound"]
        )
        db.add(db_pred)
    db.commit()

    # C. Advisor Insights
    generate_insights_for_user(db, user_id)

@router.post("/upload", response_model=List[schemas.TransactionOut], status_code=status.HTTP_201_CREATED)
async def upload_statement(
    file: UploadFile = File(...),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not file.filename.endswith('.csv'):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only CSV files are supported currently"
        )
        
    try:
        contents = await file.read()
        csv_text = contents.decode('utf-8', errors='ignore')
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to read file: {str(e)}"
        )
        
    # Parse transactions
    parsed_txns = parse_bank_statement_csv(csv_text)
    if not parsed_txns:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="No valid transactions parsed. Please check bank CSV format."
        )
        
    # Save transactions
    db_transactions = []
    for tx in parsed_txns:
        # Categorize
        category = categorize_transaction(tx["description"], db)
        
        db_txn = models.Transaction(
            user_id=current_user.id,
            date=tx["date"],
            description=tx["description"],
            debit_amount=tx["debit_amount"],
            credit_amount=tx["credit_amount"],
            balance=tx["balance"],
            bank_name=tx["bank_name"],
            category=category
        )
        db.add(db_txn)
        db_transactions.append(db_txn)
        
    db.commit()
    
    # Run analytics
    run_analytical_pipeline(db, current_user.id)
    
    # Refresh to return full models
    for tx in db_transactions:
        db.refresh(tx)
        
    return db_transactions

@router.get("", response_model=List[schemas.TransactionOut])
def get_transactions(
    skip: int = 0,
    limit: int = 100,
    search: Optional[str] = None,
    category: Optional[str] = None,
    bank_name: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    sort_by: str = "date",
    sort_order: str = "desc",
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(models.Transaction).filter(models.Transaction.user_id == current_user.id)
    
    # Filters
    if search:
        query = query.filter(models.Transaction.description.ilike(f"%{search}%"))
    if category:
        query = query.filter(models.Transaction.category == category)
    if bank_name:
        query = query.filter(models.Transaction.bank_name == bank_name)
    if start_date:
        query = query.filter(models.Transaction.date >= start_date)
    if end_date:
        query = query.filter(models.Transaction.date <= end_date)
        
    # Sorting
    sort_column = getattr(models.Transaction, sort_by, models.Transaction.date)
    if sort_order.lower() == "asc":
        query = query.order_by(sort_column.asc())
    else:
        query = query.order_by(sort_column.desc())
        
    return query.offset(skip).limit(limit).all()

@router.get("/{txn_id}", response_model=schemas.TransactionOut)
def get_transaction(
    txn_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    txn = db.query(models.Transaction).filter(
        models.Transaction.id == txn_id, 
        models.Transaction.user_id == current_user.id
    ).first()
    if not txn:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Transaction not found"
        )
    return txn

@router.delete("/{txn_id}", status_code=status.HTTP_200_OK)
def delete_transaction(
    txn_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    txn = db.query(models.Transaction).filter(
        models.Transaction.id == txn_id, 
        models.Transaction.user_id == current_user.id
    ).first()
    if not txn:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Transaction not found"
        )
    db.delete(txn)
    db.commit()
    
    # Re-run pipeline after deleting a transaction
    run_analytical_pipeline(db, current_user.id)
    return {"message": "Transaction deleted successfully"}

@router.put("/{txn_id}/category", response_model=schemas.TransactionOut)
def override_category(
    txn_id: int,
    category_in: schemas.TransactionUpdateCategory,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Verify the category exists
    category_exists = db.query(models.Category).filter(models.Category.name == category_in.category).first()
    if not category_exists:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Category '{category_in.category}' is invalid. Create the category first or use a default one."
        )

    txn = db.query(models.Transaction).filter(
        models.Transaction.id == txn_id, 
        models.Transaction.user_id == current_user.id
    ).first()
    if not txn:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Transaction not found"
        )
        
    txn.category = category_in.category
    db.commit()
    
    # Re-run pipeline to update anomalies and advisor insights based on new classification
    run_analytical_pipeline(db, current_user.id)
    db.refresh(txn)
    return txn
