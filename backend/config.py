from pydantic_settings import BaseSettings
from functools import lru_cache

class Settings(BaseSettings):
    groq_api_key: str
    groq_model: str = "openai/gpt-oss-120b"  # llama3-70b-8192 was retired by Groq on 2025-08-30
    allowed_origins: str = "http://localhost:3000"
    upload_dir: str = "./uploads"
    vector_dir: str = "./vector_store"
    app_env: str = "development"
    max_upload_mb: int = 20
    chunk_size: int = 800
    chunk_overlap: int = 100
    top_k_results: int = 5

    class Config:
        env_file = ".env"

    @property
    def origins_list(self) -> list[str]:
        return [o.strip() for o in self.allowed_origins.split(",")]

@lru_cache
def get_settings() -> Settings:
    return Settings()