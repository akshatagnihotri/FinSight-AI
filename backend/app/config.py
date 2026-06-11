import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "FinSight AI"
    API_V1_STR: str = "/api/v1"
    
    # Security
    JWT_SECRET: str = os.getenv("JWT_SECRET", "finsight_ai_super_secret_key_change_me_in_production_1234567890")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days for ease of use
    
    # Database
    # Default to sqlite relative to database directory
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///../database/finsight.db")
    
    # CORS
    BACKEND_CORS_ORIGINS: list[str] = [
        "http://localhost:5173",  # Vite default
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "https://finsight-ai.vercel.app",  # Production frontend placeholder
    ]

    class Config:
        case_sensitive = True

settings = Settings()
