from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, date, timedelta
from collections import defaultdict
import re

from app import models, schemas
from app.database import get_db
from app.auth import get_current_user

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

def clean_merchant_name(desc: str) -> str:
    """
    Cleans up transaction descriptions to identify core merchants (e.g. "Swiggy Bangalore" -> "Swiggy")
    """
    desc = desc.upper()
    # Simple regex mappings for well-known merchants
    for brand in ["SWIGGY", "ZOMATO", "UBER", "OLA", "AMAZON", "FLIPKART", "NETFLIX", "SPOTIFY", "ZEPTO", "BLINKIT", "AIRTEL", "JIO"]:
        if brand in desc:
            return brand.capitalize()
    
    # Strip numbers, transaction IDs, UPI IDs
    desc = re.sub(r'UPI/.*?/', '', desc)
    desc = re.sub(r'\d+', '', desc)
    desc = re.sub(r'[^\w\s]', ' ', desc)
    desc = ' '.join(desc.split())
    
    if len(desc) > 20:
        return desc[:20].strip().title()
    return desc.strip().title() if desc.strip() else "Other Merchant"

@router.get("/summary", response_model=schemas.DashboardSummary)
def get_summary(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Fetch all transactions to calculate
    txns = db.query(models.Transaction).filter(models.Transaction.user_id == current_user.id).all()
    if not txns:
        return schemas.DashboardSummary(
            monthly_spending=0.0,
            monthly_income=0.0,
            savings=0.0,
            savings_rate=0.0,
            top_expense_category="None",
            average_transaction_value=0.0
        )
        
    # Get the latest transaction month as active month
    latest_txn = max(txns, key=lambda x: x.date)
    active_year = latest_txn.date.year
    active_month = latest_txn.date.month
    
    # Filter active month txns
    month_txns = [t for t in txns if t.date.year == active_year and t.date.month == active_month]
    
    monthly_spending = sum(t.debit_amount for t in month_txns)
    monthly_income = sum(t.credit_amount for t in month_txns)
    savings = monthly_income - monthly_spending
    
    savings_rate = 0.0
    if monthly_income > 0:
        savings_rate = (savings / monthly_income) * 100
        
    # Top expense category
    category_spending = defaultdict(float)
    debit_count = 0
    for t in month_txns:
        if t.debit_amount > 0:
            category_spending[t.category] += t.debit_amount
            debit_count += 1
            
    top_cat = "None"
    if category_spending:
        top_cat = max(category_spending, key=category_spending.get)
        
    avg_txn = 0.0
    if debit_count > 0:
        avg_txn = monthly_spending / debit_count
        
    return schemas.DashboardSummary(
        monthly_spending=round(monthly_spending, 2),
        monthly_income=round(monthly_income, 2),
        savings=round(savings, 2),
        savings_rate=round(savings_rate, 2),
        top_expense_category=top_cat,
        average_transaction_value=round(avg_txn, 2)
    )

@router.get("/charts", response_model=schemas.DashboardCharts)
def get_charts(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    txns = db.query(models.Transaction).filter(models.Transaction.user_id == current_user.id).all()
    if not txns:
        return schemas.DashboardCharts(
            spending_trend=[],
            income_vs_expense=[],
            category_breakdown=[],
            monthly_comparison=[],
            cash_flow_trend=[],
            top_merchants=[]
        )
        
    # Categories for colors
    categories_db = db.query(models.Category).all()
    category_colors = {c.name: c.color for c in categories_db}
    
    # Latest transaction month
    latest_txn = max(txns, key=lambda x: x.date)
    active_year = latest_txn.date.year
    active_month = latest_txn.date.month
    
    # 1. Spending Trend (Daily debit amount in active month)
    daily_spend = defaultdict(float)
    month_txns = [t for t in txns if t.date.year == active_year and t.date.month == active_month]
    
    for t in month_txns:
        if t.debit_amount > 0:
            daily_spend[t.date.strftime("%Y-%m-%d")] += t.debit_amount
            
    spending_trend = []
    # Fill in all days in the active month up to the max txn date or 30/31 days
    # For chart smoothness, sort daily spending
    for d_str in sorted(daily_spend.keys()):
        spending_trend.append(schemas.SpendingTrendItem(
            date=datetime.strptime(d_str, "%Y-%m-%d").strftime("%d %b"),
            amount=round(daily_spend[d_str], 2)
        ))
        
    # 2. Income vs Expense (Monthly comparison across all months)
    monthly_inc_exp = defaultdict(lambda: {"income": 0.0, "expense": 0.0})
    for t in txns:
        ym = t.date.strftime("%Y-%m")
        if t.credit_amount > 0:
            monthly_inc_exp[ym]["income"] += t.credit_amount
        if t.debit_amount > 0:
            monthly_inc_exp[ym]["expense"] += t.debit_amount
            
    income_vs_expense = []
    for ym in sorted(monthly_inc_exp.keys()):
        month_label = datetime.strptime(ym, "%Y-%m").strftime("%b %Y")
        income_vs_expense.append(schemas.IncomeVsExpenseItem(
            month=month_label,
            income=round(monthly_inc_exp[ym]["income"], 2),
            expense=round(monthly_inc_exp[ym]["expense"], 2)
        ))
        
    # 3. Category Breakdown (Pie Chart data for active month)
    cat_breakdown = defaultdict(float)
    total_debit = 0.0
    for t in month_txns:
        if t.debit_amount > 0:
            cat_breakdown[t.category] += t.debit_amount
            total_debit += t.debit_amount
            
    category_breakdown = []
    for cat, amt in cat_breakdown.items():
        percentage = (amt / total_debit * 100) if total_debit > 0 else 0
        color = category_colors.get(cat, "#6B7280") # Fallback gray
        category_breakdown.append(schemas.CategoryBreakdownItem(
            category=cat,
            amount=round(amt, 2),
            percentage=round(percentage, 1),
            color=color
        ))
    # Sort category breakdown by amount descending
    category_breakdown.sort(key=lambda x: x.amount, reverse=True)

    # 4. Monthly Comparison (Spending over last 6 months)
    monthly_comparison = []
    # Grab the last 6 months of spending
    sorted_ym = sorted(monthly_inc_exp.keys())
    for ym in sorted_ym[-6:]:
        month_label = datetime.strptime(ym, "%Y-%m").strftime("%b %Y")
        monthly_comparison.append(schemas.MonthlyComparisonItem(
            month=month_label,
            amount=round(monthly_inc_exp[ym]["expense"], 2)
        ))

    # 5. Cash Flow Trend (Daily balance in active month)
    # Get transactions sorted by date
    sorted_month_txns = sorted(month_txns, key=lambda x: x.date)
    cash_flow_trend = []
    
    # If statements have balance column, we use it directly, else we simulate
    last_balance = 0.0
    for t in sorted_month_txns:
        # Save date and balance
        date_str = t.date.strftime("%d %b")
        # Ensure we only have one entry per date to avoid overlapping chart coordinates
        if cash_flow_trend and cash_flow_trend[-1].date == date_str:
            cash_flow_trend[-1].balance = round(t.balance if t.balance else last_balance, 2)
        else:
            cash_flow_trend.append(schemas.CashFlowTrendItem(
                date=date_str,
                balance=round(t.balance if t.balance else last_balance, 2)
            ))
        last_balance = t.balance if t.balance else last_balance

    # 6. Top Merchants (Top spending outlets)
    merchant_spending = defaultdict(float)
    merchant_counts = defaultdict(int)
    for t in txns:
        if t.debit_amount > 0:
            m_name = clean_merchant_name(t.description)
            merchant_spending[m_name] += t.debit_amount
            merchant_counts[m_name] += 1
            
    top_merchants = []
    for merch, amt in merchant_spending.items():
        top_merchants.append(schemas.TopMerchantItem(
            merchant=merch,
            amount=round(amt, 2),
            count=merchant_counts[merch]
        ))
    # Sort by amount descending, take top 6
    top_merchants.sort(key=lambda x: x.amount, reverse=True)
    top_merchants = top_merchants[:6]

    return schemas.DashboardCharts(
        spending_trend=spending_trend,
        income_vs_expense=income_vs_expense,
        category_breakdown=category_breakdown,
        monthly_comparison=monthly_comparison,
        cash_flow_trend=cash_flow_trend,
        top_merchants=top_merchants
    )
