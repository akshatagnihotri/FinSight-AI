from pydantic import BaseModel, EmailStr, Field
from datetime import date, datetime
from typing import Optional, List

# Token Schemas
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None
    user_id: Optional[int] = None

# User Schemas
class UserBase(BaseModel):
    email: EmailStr
    full_name: str

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserChangePassword(BaseModel):
    current_password: str
    new_password: str

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None

class UserOut(UserBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# Transaction Schemas
class TransactionBase(BaseModel):
    date: date
    description: str
    debit_amount: float = 0.0
    credit_amount: float = 0.0
    balance: float = 0.0
    category: str = "Miscellaneous"
    bank_name: str = "Custom"
    is_anomaly: bool = False
    anomaly_score: float = 0.0
    anomaly_reason: Optional[str] = None

class TransactionCreate(TransactionBase):
    pass

class TransactionUpdateCategory(BaseModel):
    category: str

class TransactionOut(TransactionBase):
    id: int
    user_id: int
    created_at: datetime

    class Config:
        from_attributes = True

# Category Schemas
class CategoryBase(BaseModel):
    name: str
    display_name: str
    color: str
    keywords: Optional[str] = None

class CategoryCreate(CategoryBase):
    pass

class CategoryOut(CategoryBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# Prediction Schemas
class PredictionBase(BaseModel):
    forecast_date: date
    category: str
    predicted_amount: float
    lower_bound: Optional[float] = None
    upper_bound: Optional[float] = None

class PredictionOut(PredictionBase):
    id: int
    user_id: int
    created_at: datetime

    class Config:
        from_attributes = True

# Anomaly Schemas
class AnomalyOut(BaseModel):
    id: int
    transaction_id: int
    user_id: int
    risk_score: float
    reason: str
    created_at: datetime
    transaction: Optional[TransactionOut] = None

    class Config:
        from_attributes = True

# Insight Schemas
class InsightBase(BaseModel):
    type: str
    content: str
    severity: str

class InsightOut(InsightBase):
    id: int
    user_id: int
    created_at: datetime

    class Config:
        from_attributes = True

# Dashboard Stats Schemas
class DashboardSummary(BaseModel):
    monthly_spending: float
    monthly_income: float
    savings: float
    savings_rate: float
    top_expense_category: str
    average_transaction_value: float

class SpendingTrendItem(BaseModel):
    date: str
    amount: float

class IncomeVsExpenseItem(BaseModel):
    month: str
    income: float
    expense: float

class CategoryBreakdownItem(BaseModel):
    category: str
    amount: float
    percentage: float
    color: str

class MonthlyComparisonItem(BaseModel):
    month: str
    amount: float

class CashFlowTrendItem(BaseModel):
    date: str
    balance: float

class TopMerchantItem(BaseModel):
    merchant: str
    amount: float
    count: int

class DashboardCharts(BaseModel):
    spending_trend: List[SpendingTrendItem]
    income_vs_expense: List[IncomeVsExpenseItem]
    category_breakdown: List[CategoryBreakdownItem]
    monthly_comparison: List[MonthlyComparisonItem]
    cash_flow_trend: List[CashFlowTrendItem]
    top_merchants: List[TopMerchantItem]
