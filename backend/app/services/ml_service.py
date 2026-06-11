import datetime
from collections import defaultdict
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.linear_model import LinearRegression

def detect_anomalies(transactions: list) -> list[dict]:
    """
    Analyzes user transactions and returns a list of detected anomalies.
    Anomalies include:
    1. Outlier amounts (using Isolation Forest).
    2. Duplicate transactions (same date, description, and debit amount).
    3. Abnormal spending behavior.
    
    Returns a list of dicts: {'transaction_id': int, 'risk_score': float, 'reason': str}
    """
    if not transactions:
        return []

    anomalies = []
    
    # Filter debit transactions for outlier detection
    debit_txns = [t for t in transactions if t.debit_amount > 0]
    if not debit_txns:
        return []

    # 1. DUPLICATE CHECKER (Deterministic)
    seen = {}
    duplicates = set()
    for t in debit_txns:
        key = (t.date, t.debit_amount, t.description.strip().lower())
        if key in seen:
            duplicates.add(t.id)
            duplicates.add(seen[key])
        else:
            seen[key] = t.id

    # 2. OUTLIER DETECTION (Isolation Forest)
    amounts = np.array([t.debit_amount for t in debit_txns])
    mean_val = np.mean(amounts)
    std_val = np.std(amounts) if len(amounts) > 1 else 0.0
    
    outlier_ids = set()
    scores = {}
    reasons = {}

    if len(debit_txns) >= 6:
        try:
            # Construct features: amount, day of week, day of month
            features = []
            for t in debit_txns:
                dt = t.date
                features.append([
                    t.debit_amount, 
                    dt.weekday(), 
                    dt.day
                ])
            
            X = np.array(features)
            clf = IsolationForest(contamination=0.05, random_state=42)
            preds = clf.fit_predict(X)
            raw_scores = clf.decision_function(X)
            
            # Map anomaly scores to 0-1 scale where 1 is highly anomalous
            min_score = np.min(raw_scores)
            max_score = np.max(raw_scores)
            range_score = max_score - min_score if max_score != min_score else 1.0
            
            for idx, t in enumerate(debit_txns):
                pred = preds[idx]
                normalized_score = 1.0 - ((raw_scores[idx] - min_score) / range_score)
                scores[t.id] = float(normalized_score)
                
                if pred == -1:
                    outlier_ids.add(t.id)
                    if t.debit_amount > mean_val + 2.0 * std_val:
                        reasons[t.id] = f"Unusually large expense: ₹{t.debit_amount:.2f} is significantly higher than your average."
                    else:
                        reasons[t.id] = "Abnormal transaction pattern detected (time/day anomaly)."
        except Exception:
            pass

    # Statistical fallback if IsolationForest is not triggered or fails
    if not outlier_ids:
        for t in debit_txns:
            if std_val > 0 and t.debit_amount > (mean_val + 2.0 * std_val) and t.debit_amount > 1000:
                outlier_ids.add(t.id)
                scores[t.id] = min(0.95, float(t.debit_amount / (mean_val + 2.5 * std_val) * 0.5 + 0.5))
                reasons[t.id] = f"Unusually large expense: ₹{t.debit_amount:.2f} (exceeds typical deviation)."
            elif t.debit_amount > mean_val * 4 and t.debit_amount > 1500:
                outlier_ids.add(t.id)
                scores[t.id] = 0.85
                reasons[t.id] = f"Unusually large expense: ₹{t.debit_amount:.2f} is 4x larger than your average."
            else:
                scores[t.id] = 0.1

    # Assemble final anomalies
    for t in debit_txns:
        is_anomaly = False
        reason_list = []
        max_score = scores.get(t.id, 0.1)

        if t.id in duplicates:
            is_anomaly = True
            max_score = max(max_score, 0.8)
            reason_list.append("Potential duplicate transaction detected.")
            
        if t.id in outlier_ids:
            is_anomaly = True
            reason_list.append(reasons.get(t.id, "Abnormal spending behavior."))

        if is_anomaly:
            anomalies.append({
                "transaction_id": t.id,
                "risk_score": max_score,
                "reason": " & ".join(reason_list)
            })

    return anomalies

def generate_forecasts(transactions: list) -> list[dict]:
    """
    Groups transactions by month, calculates monthly spending overall and by category.
    Fits a linear trend line to forecast the next month's spending.
    
    Returns list of dicts: {
        'forecast_date': date, 
        'category': str, 
        'predicted_amount': float, 
        'lower_bound': float, 
        'upper_bound': float
    }
    """
    if not transactions:
        return []

    # Parse into pandas DataFrame
    data = []
    for t in transactions:
        data.append({
            "date": pd.to_datetime(t.date),
            "category": t.category,
            "debit_amount": t.debit_amount,
            "credit_amount": t.credit_amount
        })
    df = pd.DataFrame(data)
    
    # We want to predict next month
    current_date = datetime.date.today()
    next_month_first = (current_date.replace(day=1) + datetime.timedelta(days=32)).replace(day=1)
    
    # Calculate overall total spending and category spending monthly
    df['year_month'] = df['date'].dt.to_period('M')
    
    # Group by month and category
    monthly_cat = df.groupby(['year_month', 'category'])['debit_amount'].sum().reset_index()
    # Group by month for total spending
    monthly_total = df.groupby('year_month')['debit_amount'].sum().reset_index()
    monthly_income = df.groupby('year_month')['credit_amount'].sum().reset_index()
    
    forecasts = []
    
    # 1. Forecast Total Spending
    total_forecast = forecast_series(monthly_total, 'debit_amount', next_month_first, "Total")
    if total_forecast:
        forecasts.append(total_forecast)
        
    # 2. Forecast Category Spending
    categories = df['category'].unique()
    for cat in categories:
        cat_df = monthly_cat[monthly_cat['category'] == cat]
        if not cat_df.empty:
            cat_forecast = forecast_series(cat_df, 'debit_amount', next_month_first, cat)
            if cat_forecast:
                forecasts.append(cat_forecast)
                
    # 3. Forecast Savings (Income - Expenses)
    monthly_savings = monthly_total.copy()
    monthly_savings = monthly_savings.merge(monthly_income, on='year_month', how='outer').fillna(0)
    monthly_savings['savings'] = monthly_savings['credit_amount'] - monthly_savings['debit_amount']
    
    savings_forecast = forecast_series(monthly_savings, 'savings', next_month_first, "Savings")
    if savings_forecast:
        forecasts.append(savings_forecast)

    return forecasts

def forecast_series(monthly_df: pd.DataFrame, value_col: str, next_month: datetime.date, category_name: str) -> dict:
    """
    Fits regression to forecast the value_col for next_month.
    """
    if len(monthly_df) == 0:
        return None
        
    monthly_df = monthly_df.sort_values('year_month')
    X = np.arange(len(monthly_df)).reshape(-1, 1)
    y = monthly_df[value_col].values
    
    if len(monthly_df) == 1:
        predicted = float(y[0])
    else:
        try:
            model = LinearRegression()
            model.fit(X, y)
            next_idx = np.array([[len(monthly_df)]])
            predicted = float(model.predict(next_idx)[0])
        except Exception:
            predicted = float(np.mean(y))
        
    # Ensure no negative expense predictions
    if category_name != "Savings" and predicted < 0:
        predicted = max(0.0, float(np.mean(y)))

    std_val = float(np.std(y)) if len(y) > 1 else (predicted * 0.1)
    lower_bound = predicted - (1.28 * std_val)
    upper_bound = predicted + (1.28 * std_val)
    
    if category_name != "Savings":
        lower_bound = max(0.0, lower_bound)
        upper_bound = max(0.0, upper_bound)
        
    return {
        "forecast_date": next_month,
        "category": category_name,
        "predicted_amount": round(predicted, 2),
        "lower_bound": round(lower_bound, 2),
        "upper_bound": round(upper_bound, 2)
    }
