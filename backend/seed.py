import os
import sys
import datetime
from sqlalchemy.orm import Session

# Ensure app is importable
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.database import engine, Base, SessionLocal
from app.models import User, Transaction, Category, Prediction, Anomaly, Insight
from app.auth import get_password_hash
from app.services.categorizer import DEFAULT_CATEGORIES
from app.routes.transactions import run_analytical_pipeline

# Ensure folders exist
os.makedirs("../docs", exist_ok=True)
os.makedirs("../database", exist_ok=True)

def generate_sample_statements():
    """
    Generates realistic sample bank statements in the docs/ directory.
    This lets users easily download and test the statement upload feature.
    """
    # 1. HDFC Statement
    hdfc_content = """Date,Narration,Value Date,Chq./Ref.No.,Withdrawal Amt.,Deposit Amt.,Closing Balance
01/05/2026,SALARY CREDITED,01/05/2026,TXN10001,,125000.00,125000.00
02/05/2026,HOUSE RENT PAY,02/05/2026,TXN10002,22000.00,,103000.00
03/05/2026,SWIGGY BANGALORE,03/05/2026,TXN10003,450.00,,102550.00
04/05/2026,ZOMATO FOOD DELIV,04/05/2026,TXN10004,820.00,,101730.00
06/05/2026,AMAZON SELLER IND,06/05/2026,TXN10005,3200.00,,98530.00
08/05/2026,UBER RIDE SHARING,08/05/2026,TXN10006,350.00,,98180.00
10/05/2026,JIO RECHARGE MOB,10/05/2026,TXN10007,749.00,,97431.00
12/05/2026,NETFLIX INDIA,12/05/2026,TXN10008,649.00,,96782.00
14/05/2026,APOLLO PHARMACY,14/05/2026,TXN10009,1200.00,,95582.00
15/05/2026,ZERODHA MUTUAL FUND,15/05/2026,TXN10010,15000.00,,80582.00
18/05/2026,SWIGGY BANGALORE,18/05/2026,TXN10011,540.00,,80042.00
18/05/2026,SWIGGY BANGALORE,18/05/2026,TXN10011,540.00,,79502.00
20/05/2026,OLA CAB RIDE,20/05/2026,TXN10012,420.00,,79082.00
22/05/2026,ZOMATO FOOD DELIV,22/05/2026,TXN10013,650.00,,78432.00
24/05/2026,ELECTRICITY BILL GPAY,24/05/2026,TXN10014,4200.00,,74232.00
25/05/2026,AMAZON SELLER IND,25/05/2026,TXN10015,18900.00,,55332.00
28/05/2026,BOOKMYSHOW TICKETS,28/05/2026,TXN10016,1200.00,,54132.00
30/05/2026,COURSERA TRAINING,30/05/2026,TXN10017,3500.00,,50632.00
"""
    with open("../docs/sample_hdfc_statement.csv", "w", encoding="utf-8") as f:
        f.write(hdfc_content.strip())
        
    # 2. SBI Statement
    sbi_content = """Txn Date,Value Date,Description,Ref No./Cheque No.,Debit,Credit,Balance
01/06/2026,01/06/2026,SALARY OFFSHORE PAY,,130000.00,,130000.00
02/06/2026,02/06/2026,UPI-RENT PAY-GPAY,,22000.00,,108000.00
04/06/2026,04/06/2026,SWIGGY FOOD ORDER,,620.00,,107380.00
06/06/2026,06/06/2026,AMAZON SHOPPING,,4200.00,,103180.00
09/06/2026,09/06/2026,SHELL PETROL PUMP,,1500.00,,101680.00
11/06/2026,11/06/2026,AIRTEL DTH BILL,,999.00,,100681.00
15/06/2026,15/06/2026,GROWW SIP PAYMENT,,15000.00,,85681.00
18/06/2026,18/06/2026,SPOTIFY MUSIC,,179.00,,85502.00
20/06/2026,20/06/2026,FORTIS HOSPITAL HOSP,,8500.00,,77002.00
22/06/2026,22/06/2026,ZOMATO FOOD DELIV,,740.00,,76262.00
24/06/2026,24/06/2026,ELECTRICITY BOARD BILL,,3800.00,,72462.00
25/06/2026,25/06/2026,AMAZON BRAND ELECTRONICS,,54000.00,,18462.00
28/06/2026,28/06/2026,STARBUCKS COFFEE,,350.00,,18112.00
30/06/2026,30/06/2026,ATM CASH WITHDRAWAL,,5000.00,,13112.00
"""
    with open("../docs/sample_sbi_statement.csv", "w", encoding="utf-8") as f:
        f.write(sbi_content.strip())
        
    print("Sample statements created in ../docs/")

def seed_database():
    """
    Seeds database with mock data, so the dashboard is fully visible on first login.
    """
    db = SessionLocal()
    try:
        # Create Tables
        Base.metadata.create_all(bind=engine)
        
        # Seed Categories
        print("Seeding categories...")
        for cat in DEFAULT_CATEGORIES:
            existing = db.query(Category).filter(Category.name == cat["name"]).first()
            if not existing:
                db.add(Category(
                    name=cat["name"],
                    display_name=cat["display_name"],
                    color=cat["color"],
                    keywords=cat["keywords"]
                ))
        db.commit()

        # Seed Demo User
        print("Checking demo user...")
        demo_email = "demo@finsight.com"
        demo_user = db.query(User).filter(User.email == demo_email).first()
        if not demo_user:
            demo_user = User(
                email=demo_email,
                full_name="Demo User",
                password_hash=get_password_hash("demo1234")
            )
            db.add(demo_user)
            db.commit()
            db.refresh(demo_user)
            print(f"Created demo user: {demo_email} / demo1234")
        else:
            print("Demo user already exists.")

        # Seed Historical Transactions if empty
        txn_count = db.query(Transaction).filter(Transaction.user_id == demo_user.id).count()
        if txn_count == 0:
            print("Seeding transactions...")
            # We will generate 4 months of historical transactions (Jan, Feb, Mar, Apr 2026)
            start_date = datetime.date(2026, 1, 1)
            
            # Categories maps
            cats = {
                "Salary": ["Salary offshore pay", "Stipend monthly"],
                "Food": ["Swiggy Bangalore", "Zomato online", "Starbucks cafe", "Dineout restro"],
                "Shopping": ["Amazon.in retail", "Flipkart order", "Zara clothing", "Decathlon sports"],
                "Utilities": ["Electricity bill board", "Airtel wifi", "Jio recharge", "Water utility"],
                "Travel": ["Uber ride", "Ola cab transport", "Shell fuel pump", "IRCTC ticket"],
                "Entertainment": ["Netflix subscription", "Spotify premium", "Cinema movie show"],
                "Healthcare": ["Apollo pharmacy", "Dental clinic checkup"],
                "Investments": ["Groww mutual fund SIP", "Zerodha share purchase"],
                "Education": ["Udemy online course", "Book store purchase"],
                "Miscellaneous": ["Atm cash withdrawal", "Local vendor UPI"]
            }
            
            # Custom mock data pattern per month
            transactions_to_add = []
            for month_idx in range(4): # Jan, Feb, Mar, Apr
                year = 2026
                month = month_idx + 1
                
                # 1. Salary Credit (1st of month)
                salary_amount = 120000.00 + (month_idx * 2000)
                bal = salary_amount
                transactions_to_add.append(Transaction(
                    user_id=demo_user.id,
                    date=datetime.date(year, month, 1),
                    description="Salary Offshore Pay",
                    debit_amount=0.0,
                    credit_amount=salary_amount,
                    balance=bal,
                    category="Salary",
                    bank_name="HDFC"
                ))
                
                # 2. Rent Debit (2nd of month)
                bal -= 22000.00
                transactions_to_add.append(Transaction(
                    user_id=demo_user.id,
                    date=datetime.date(year, month, 2),
                    description="House rent payment GPAY",
                    debit_amount=22000.00,
                    credit_amount=0.0,
                    balance=bal,
                    category="Utilities",
                    bank_name="HDFC"
                ))

                # 3. SIP Investment (15th of month)
                bal -= 15000.00
                transactions_to_add.append(Transaction(
                    user_id=demo_user.id,
                    date=datetime.date(year, month, 15),
                    description="Groww Mutual Fund SIP",
                    debit_amount=15000.00,
                    credit_amount=0.0,
                    balance=bal,
                    category="Investments",
                    bank_name="HDFC"
                ))
                
                # 4. Standard utilities (10th & 24th)
                bal -= 800.00
                transactions_to_add.append(Transaction(
                    user_id=demo_user.id,
                    date=datetime.date(year, month, 10),
                    description="Airtel Wifi Recharge",
                    debit_amount=800.00,
                    credit_amount=0.0,
                    balance=bal,
                    category="Utilities",
                    bank_name="HDFC"
                ))
                
                elec = 3000.00 + (month_idx * 300)
                bal -= elec
                transactions_to_add.append(Transaction(
                    user_id=demo_user.id,
                    date=datetime.date(year, month, 24),
                    description="Electricity Bill Board",
                    debit_amount=elec,
                    credit_amount=0.0,
                    balance=bal,
                    category="Utilities",
                    bank_name="HDFC"
                ))

                # 5. Food transactions (various dates)
                food_tx = [
                    (4, "Swiggy Bangalore", 350.00),
                    (11, "Zomato online", 720.00),
                    (18, "Starbucks cafe", 450.00),
                    (25, "Zomato online", 600.00)
                ]
                for day, desc, amt in food_tx:
                    bal -= amt
                    transactions_to_add.append(Transaction(
                        user_id=demo_user.id,
                        date=datetime.date(year, month, day),
                        description=desc,
                        debit_amount=amt,
                        credit_amount=0.0,
                        balance=bal,
                        category="Food",
                        bank_name="HDFC"
                    ))

                # 6. Shopping & Transport
                bal -= 3500.00
                transactions_to_add.append(Transaction(
                    user_id=demo_user.id,
                    date=datetime.date(year, month, 8),
                    description="Amazon.in retail shopping",
                    debit_amount=3500.00,
                    credit_amount=0.0,
                    balance=bal,
                    category="Shopping",
                    bank_name="HDFC"
                ))
                
                bal -= 450.00
                transactions_to_add.append(Transaction(
                    user_id=demo_user.id,
                    date=datetime.date(year, month, 7),
                    description="Uber ride transport",
                    debit_amount=450.00,
                    credit_amount=0.0,
                    balance=bal,
                    category="Travel",
                    bank_name="HDFC"
                ))
                
                bal -= 380.00
                transactions_to_add.append(Transaction(
                    user_id=demo_user.id,
                    date=datetime.date(year, month, 21),
                    description="Ola cab transport",
                    debit_amount=380.00,
                    credit_amount=0.0,
                    balance=bal,
                    category="Travel",
                    bank_name="HDFC"
                ))

                # 7. Entertainment
                bal -= 649.00
                transactions_to_add.append(Transaction(
                    user_id=demo_user.id,
                    date=datetime.date(year, month, 12),
                    description="Netflix subscription",
                    debit_amount=649.00,
                    credit_amount=0.0,
                    balance=bal,
                    category="Entertainment",
                    bank_name="HDFC"
                ))
                
                # Introduce a duplicate transaction in March for duplicate anomaly check
                if month == 3:
                    # Duplicate swiggy order
                    transactions_to_add.append(Transaction(
                        user_id=demo_user.id,
                        date=datetime.date(year, month, 18),
                        description="Swiggy Bangalore",
                        debit_amount=540.00,
                        credit_amount=0.0,
                        balance=bal - 540.00,
                        category="Food",
                        bank_name="HDFC"
                    ))
                    bal -= 540.00
                    
                # Introduce a shopping anomaly in April
                if month == 4:
                    # Massive spike anomaly
                    bal -= 45000.00
                    transactions_to_add.append(Transaction(
                        user_id=demo_user.id,
                        date=datetime.date(year, month, 27),
                        description="Apple reseller electronics store",
                        debit_amount=45000.00,
                        credit_amount=0.0,
                        balance=bal,
                        category="Shopping",
                        bank_name="HDFC"
                    ))

            # Add all transactions
            db.bulk_save_objects(transactions_to_add)
            db.commit()
            print("Created 4 months of financial histories.")
            
            # Now run pipeline to calculate anomalies, forecasts, and insights automatically!
            print("Running initial analytics pipelines...")
            run_analytical_pipeline(db, demo_user.id)
            print("Analytics pipeline ran successfully.")
            
        else:
            print(f"Transactions already exist ({txn_count} records). Skipping transaction seed.")
            
    finally:
        db.close()

if __name__ == "__main__":
    generate_sample_statements()
    seed_database()
    print("Database seeding completed successfully.")
