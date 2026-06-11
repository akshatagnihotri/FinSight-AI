import re
from typing import List, Dict
from sqlalchemy.orm import Session
from app.models import Category

DEFAULT_CATEGORIES = [
    {"name": "Salary", "display_name": "Salary & Income", "color": "#10B981", "keywords": "salary,stipend,payroll,bonus,employer,credited,dividend"},
    {"name": "Food", "display_name": "Food & Dining", "color": "#F59E0B", "keywords": "swiggy,zomato,restaurant,food,dine,cafe,starbucks,pizza,burger,grocery,blinkit,zepto,instamart,supermarket,mcdonalds,kfc,eat"},
    {"name": "Shopping", "display_name": "Shopping", "color": "#EC4899", "keywords": "amazon,flipkart,myntra,shopping,ajio,zara,h&m,decathlon,retail,store,clothing,e-commerce,mall"},
    {"name": "Utilities", "display_name": "Bills & Utilities", "color": "#3B82F6", "keywords": "electricity,bill,water,gas,power,recharge,jio,airtel,postpaid,broadband,wifi,dth,electricity bill,phonepe,gpay,insurance"},
    {"name": "Travel", "display_name": "Travel & Transport", "color": "#8B5CF6", "keywords": "uber,ola,rapido,transport,irctc,flight,bus,train,metro,fuel,petrol,diesel,cab,taxi,shell,makemytrip,goibibo,toll"},
    {"name": "Entertainment", "display_name": "Entertainment", "color": "#EF4444", "keywords": "netflix,prime,hotstar,spotify,cinema,movie,bookmyshow,ticket,game,steam,playstation,pub,club,bar,brewery,youtube,subscription"},
    {"name": "Healthcare", "display_name": "Healthcare & Medical", "color": "#14B8A6", "keywords": "hospital,pharmacy,medical,medicine,doctor,clinic,dental,lab,diagnostics,pharmeasy,apolo,apollo"},
    {"name": "Investments", "display_name": "Savings & Investments", "color": "#6366F1", "keywords": "mutual fund,sip,zerodha,groww,stock,share,invest,fd,rd,gold,crypto,indmoney,etmoney"},
    {"name": "Education", "display_name": "Education", "color": "#F97316", "keywords": "school,college,fee,course,udemy,coursera,book,tuition,training,stationery"},
    {"name": "Miscellaneous", "display_name": "Miscellaneous", "color": "#6B7280", "keywords": "misc,other,unknown,cash,atm"}
]

def initialize_default_categories(db: Session):
    """
    Seeds default categories into the database if the table is empty.
    """
    count = db.query(Category).count()
    if count == 0:
        for cat in DEFAULT_CATEGORIES:
            db_cat = Category(
                name=cat["name"],
                display_name=cat["display_name"],
                color=cat["color"],
                keywords=cat["keywords"]
            )
            db.add(db_cat)
        db.commit()

def categorize_transaction(description: str, db: Session) -> str:
    """
    Categorizes a transaction based on keywords from the categories table.
    """
    # Fetch all categories
    categories = db.query(Category).all()
    
    # If no categories in DB, fall back to DEFAULT_CATEGORIES
    cat_list = categories if categories else DEFAULT_CATEGORIES
    
    description_lower = description.lower()
    
    # Check each category's keywords
    for cat in cat_list:
        # If Category object from DB, fetch attributes, otherwise dictionary access
        keywords_str = cat.keywords if hasattr(cat, 'keywords') else cat.get('keywords', '')
        cat_name = cat.name if hasattr(cat, 'name') else cat.get('name', 'Miscellaneous')
        
        if not keywords_str:
            continue
            
        keywords = [kw.strip().lower() for kw in keywords_str.split(',') if kw.strip()]
        for keyword in keywords:
            # Word boundary check or substring match
            # Substring match is more flexible for transaction narrations
            if keyword in description_lower:
                return cat_name
                
    return "Miscellaneous"
