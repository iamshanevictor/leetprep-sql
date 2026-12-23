import os


DEFAULT_CORS_ORIGINS = "http://localhost:5173,http://localhost:5174,https://leetprepsql.vercel.app"

class Config:
    """Base application configuration."""

    APP_NAME = "LeetPrep-SQL"
    SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-key-change-me")
    JSON_SORT_KEYS = False
    CORS_ORIGINS = [
        origin.strip()
        for origin in (
            os.getenv("CORS_ORIGINS")
            or os.getenv("FRONTEND_ORIGIN")
            or DEFAULT_CORS_ORIGINS
        ).split(",")
        if origin.strip()
    ]
