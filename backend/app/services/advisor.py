import datetime
from collections import defaultdict
from sqlalchemy.orm import Session
from app.models import Transaction, Insight, Anomaly

def generate_insights_for_user(db: Session, user_id: int) -> list[Insight]:
    """
    Analyzes user transactions and creates personalized, actionable insights in the database.
    Deletes old insights for the user and generates fresh ones.
    """
    # Delete old insights
    db.query(Insight).filter(Insight.user_id == user_id).delete()
    
    # Fetch user transactions
    transactions = db.query(Transaction).filter(Transaction.user_id == user_id).all()
    if not transactions:
        # Create default basic insights
        insights = [
            Insight(
                user_id=user_id,
                type="saving_tip",
                content="Welcome to FinSight AI! Upload a bank statement to receive automated financial recommendations and alerts.",
                severity="info"
            )
        ]
        for ins in insights:
            db.add(ins)
        db.commit()
        return insights

    # Group transactions by month
    monthly_debit = defaultdict(float)
    monthly_credit = defaultdict(float)
    monthly_cat_debit = defaultdict(lambda: defaultdict(float))
    
    for t in transactions:
        ym = t.date.strftime("%Y-%m")
        if t.debit_amount > 0:
            monthly_debit[ym] += t.debit_amount
            monthly_cat_debit[ym][t.category] += t.debit_amount
        if t.credit_amount > 0:
            monthly_credit[ym] += t.credit_amount

    # Get sorted list of months
    months = sorted(list(set(list(monthly_debit.keys()) + list(monthly_credit.keys()))))
    if not months:
        return []

    latest_month = months[-1]
    prev_month = months[-2] if len(months) > 1 else None
    
    latest_spend = monthly_debit[latest_month]
    latest_income = monthly_credit[latest_month]
    latest_savings = latest_income - latest_spend
    
    insights = []

    # 1. Savings Rate Analysis
    if latest_income > 0:
        savings_rate = (latest_savings / latest_income) * 100
        if savings_rate < 10:
            insights.append(Insight(
                user_id=user_id,
                type="savings_alert",
                content=f"Your savings rate this month is low at {savings_rate:.1f}%. Aim to save at least 20% of your income by cutting down on non-essential spending.",
                severity="warning"
            ))
        elif savings_rate >= 30:
            insights.append(Insight(
                user_id=user_id,
                type="savings_success",
                content=f"Excellent job! You saved {savings_rate:.1f}% (₹{latest_savings:,.2f}) of your income this month. Consider channeling this surplus into mutual funds or SIPs.",
                severity="success"
            ))
        else:
            insights.append(Insight(
                user_id=user_id,
                type="savings_info",
                content=f"Your savings rate is healthy at {savings_rate:.1f}% (₹{latest_savings:,.2f}) this month. Keep it up!",
                severity="info"
            ))
    else:
        # If no income recorded
        insights.append(Insight(
            user_id=user_id,
            type="savings_alert",
            content="We didn't detect any income this month. Ensure your salary or deposits are imported, or monitor your spending rate closely.",
            severity="warning"
        ))

    # 2. Food Category Check
    latest_food = monthly_cat_debit[latest_month].get("Food", 0.0)
    if latest_spend > 0 and latest_food > 0:
        food_percentage = (latest_food / latest_spend) * 100
        if food_percentage > 25:
            reduction_savings = latest_food * 0.15
            insights.append(Insight(
                user_id=user_id,
                type="food_budget_alert",
                content=f"You spent {food_percentage:.1f}% of your monthly expenses (₹{latest_food:,.2f}) on Food. Reducing restaurant dining/delivery by 15% could save you ₹{reduction_savings:,.2f} monthly.",
                severity="warning"
            ))

    # 3. Monthly Comparison (if previous month exists)
    if prev_month:
        prev_spend = monthly_debit[prev_month]
        if prev_spend > 0:
            spend_change = ((latest_spend - prev_spend) / prev_spend) * 100
            if spend_change > 15:
                insights.append(Insight(
                    user_id=user_id,
                    type="spending_spike",
                    content=f"Your total spending increased by {spend_change:.1f}% compared to last month. Consider reviewing your transactions to spot leaks.",
                    severity="warning"
                ))
            elif spend_change < -10:
                insights.append(Insight(
                    user_id=user_id,
                    type="spending_decrease",
                    content=f"Amazing! You spent {abs(spend_change):.1f}% less than last month. Keep up this disciplined budget management!",
                    severity="success"
                ))
        
        # Check category increases
        for cat, amt in monthly_cat_debit[latest_month].items():
            prev_amt = monthly_cat_debit[prev_month].get(cat, 0.0)
            if prev_amt > 500: # only alert if there was baseline spending
                cat_change = ((amt - prev_amt) / prev_amt) * 100
                if cat_change > 20:
                    insights.append(Insight(
                        user_id=user_id,
                        type="category_spike",
                        content=f"{cat} spending increased by {cat_change:.1f}% (up by ₹{amt - prev_amt:,.2f}) compared to last month.",
                        severity="info"
                    ))

    # 4. Shopping & Entertainment check
    latest_shopping = monthly_cat_debit[latest_month].get("Shopping", 0.0)
    latest_entertainment = monthly_cat_debit[latest_month].get("Entertainment", 0.0)
    lifestyle_spend = latest_shopping + latest_entertainment
    if latest_spend > 0 and lifestyle_spend > 0:
        lifestyle_pct = (lifestyle_spend / latest_spend) * 100
        if lifestyle_pct > 30:
            insights.append(Insight(
                user_id=user_id,
                type="lifestyle_spend",
                content=f"Shopping and entertainment represent {lifestyle_pct:.1f}% of your monthly outflow. Trimming this category by 10% would save you ₹{lifestyle_spend * 0.1:.2f}.",
                severity="info"
            ))

    # 5. Anomalies count warning
    anomalies_count = db.query(Anomaly).filter(Anomaly.user_id == user_id).count()
    if anomalies_count > 0:
        insights.append(Insight(
            user_id=user_id,
            type="anomalies_alert",
            content=f"We flagged {anomalies_count} potential anomalies or duplicate entries in your statements. Please check the Anomalies explorer.",
            severity="warning"
        ))

    # Commit to DB
    for ins in insights:
        db.add(ins)
    db.commit()
    
    return insights
