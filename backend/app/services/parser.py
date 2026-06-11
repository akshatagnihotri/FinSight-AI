import io
import csv
import re
from datetime import datetime
from typing import List, Dict, Any

def clean_amount(val: str) -> float:
    if not val:
        return 0.0
    # Remove currency symbols, commas, spaces
    cleaned = re.sub(r'[^\d\.\-]', '', val)
    try:
        return float(cleaned)
    except ValueError:
        return 0.0

def parse_date(date_str: str) -> datetime.date:
    date_str = date_str.strip()
    # Support various common formats: DD/MM/YY, DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD
    for fmt in ('%d/%m/%y', '%d/%m/%Y', '%d-%m-%Y', '%Y-%m-%d', '%d %b %Y', '%b %d, %Y'):
        try:
            return datetime.strptime(date_str, fmt).date()
        except ValueError:
            continue
    # Fallback to current date if parsing fails
    return datetime.today().date()

def detect_bank_and_header(rows: List[List[str]]) -> tuple[str, int, Dict[str, int]]:
    """
    Detects which bank the CSV file belongs to and returns (bank_name, header_row_index, column_mapping)
    """
    for idx, row in enumerate(rows):
        # Normalize and clean cell values
        cleaned_row = [cell.strip().lower() for cell in row]
        
        # 1. SBI detection
        # Usually contains columns: "txn date", "value date", "description", "ref no./cheque no.", "debit", "credit", "balance"
        if "txn date" in cleaned_row and "balance" in cleaned_row:
            mapping = {}
            for i, cell in enumerate(cleaned_row):
                if "txn date" in cell: mapping["date"] = i
                elif "description" in cell or "narration" in cell: mapping["description"] = i
                elif "debit" in cell: mapping["debit"] = i
                elif "credit" in cell: mapping["credit"] = i
                elif "balance" in cell: mapping["balance"] = i
            if "date" in mapping and "balance" in mapping:
                return "SBI", idx, mapping
                
        # 2. HDFC detection
        # Usually contains: "narration", "value date", "chq./ref.no.", "withdrawal amt.", "deposit amt.", "closing balance"
        # Wait, the first column is "date" or "txn date" or similar
        if "narration" in cleaned_row and ("withdrawal amt" in cleaned_row or "withdrawal amt." in cleaned_row or "deposit amt" in cleaned_row or "closing balance" in cleaned_row):
            mapping = {}
            for i, cell in enumerate(cleaned_row):
                if cell in ("date", "txn date", "value date"): mapping["date"] = i
                elif "narration" in cell or "particulars" in cell: mapping["description"] = i
                elif "withdrawal" in cell: mapping["debit"] = i
                elif "deposit" in cell: mapping["credit"] = i
                elif "balance" in cell: mapping["balance"] = i
            # fallback if Date is not mapped
            if "date" not in mapping:
                mapping["date"] = 0
            return "HDFC", idx, mapping

        # 3. ICICI detection
        # Usually: "transaction date", "value date", "cheque no.", "transaction remarks", "withdrawal (dr)", "deposit (cr)", "balance"
        if "transaction remarks" in cleaned_row and "balance" in cleaned_row:
            mapping = {}
            for i, cell in enumerate(cleaned_row):
                if "transaction date" in cell or "txn date" in cell or "date" in cell: mapping["date"] = i
                elif "remarks" in cell or "particulars" in cell: mapping["description"] = i
                elif "withdrawal" in cell or "debit" in cell: mapping["debit"] = i
                elif "deposit" in cell or "credit" in cell: mapping["credit"] = i
                elif "balance" in cell: mapping["balance"] = i
            return "ICICI", idx, mapping

        # 4. Axis Bank detection
        # Usually: "tran date", "particulars", "debit", "credit", "balance"
        if "particulars" in cleaned_row and "balance" in cleaned_row:
            mapping = {}
            for i, cell in enumerate(cleaned_row):
                if "tran date" in cell or "date" in cell: mapping["date"] = i
                elif "particulars" in cell or "description" in cell: mapping["description"] = i
                elif "debit" in cell: mapping["debit"] = i
                elif "credit" in cell: mapping["credit"] = i
                elif "balance" in cell: mapping["balance"] = i
            return "Axis Bank", idx, mapping

    # Generic Fallback detection
    for idx, row in enumerate(rows):
        cleaned_row = [cell.strip().lower() for cell in row]
        # Look for a row that has at least 3 matching finance terms
        date_idx = -1
        desc_idx = -1
        debit_idx = -1
        credit_idx = -1
        balance_idx = -1
        
        for i, cell in enumerate(cleaned_row):
            if "date" in cell: date_idx = i
            elif any(k in cell for k in ("desc", "narr", "particular", "remark")): desc_idx = i
            elif any(k in cell for k in ("debit", "withdraw", "out", "expense")): debit_idx = i
            elif any(k in cell for k in ("credit", "deposit", "in", "income")): credit_idx = i
            elif "balance" in cell: balance_idx = i
            
        matches = [date_idx != -1, desc_idx != -1, debit_idx != -1 or credit_idx != -1, balance_idx != -1]
        if sum(matches) >= 3:
            mapping = {}
            if date_idx != -1: mapping["date"] = date_idx
            if desc_idx != -1: mapping["description"] = desc_idx
            if debit_idx != -1: mapping["debit"] = debit_idx
            if credit_idx != -1: mapping["credit"] = credit_idx
            if balance_idx != -1: mapping["balance"] = balance_idx
            return "Custom", idx, mapping

    # absolute default if no header matches
    return "Custom", -1, {"date": 0, "description": 1, "debit": 2, "credit": 3, "balance": 4}

def parse_bank_statement_csv(file_content: str) -> List[Dict[str, Any]]:
    """
    Parses a CSV string, automatically detects bank, headers, and extracts fields:
    Date, Description, Debit Amount, Credit Amount, Balance
    """
    # Read rows
    reader = csv.reader(io.StringIO(file_content))
    rows = list(reader)
    if not rows:
        return []
        
    bank_name, header_idx, mapping = detect_bank_and_header(rows)
    
    parsed_transactions = []
    
    # Start parsing from the row after the header
    start_row = header_idx + 1
    
    for row in rows[start_row:]:
        # Skip empty rows or summary rows (often at the end of statements)
        if not row or len(row) <= max(mapping.values(), default=0):
            continue
            
        # If the row has no date, skip it (e.g., footer rows)
        date_cell = row[mapping.get("date", 0)].strip()
        if not date_cell or date_cell.lower() in ("total", "subtotal", "date", "txn date"):
            continue
            
        # Parse fields
        txn_date = parse_date(date_cell)
        description = row[mapping.get("description", 1)].strip()
        
        debit_amount = 0.0
        if "debit" in mapping:
            debit_amount = clean_amount(row[mapping["debit"]])
            
        credit_amount = 0.0
        if "credit" in mapping:
            credit_amount = clean_amount(row[mapping["credit"]])
            
        balance = 0.0
        if "balance" in mapping:
            balance = clean_amount(row[mapping["balance"]])
            
        # Ensure at least one amount is non-zero
        if debit_amount == 0.0 and credit_amount == 0.0:
            continue
            
        parsed_transactions.append({
            "date": txn_date,
            "description": description,
            "debit_amount": debit_amount,
            "credit_amount": credit_amount,
            "balance": balance,
            "bank_name": bank_name
        })
        
    return parsed_transactions
