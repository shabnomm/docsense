from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class DocumentMeta(BaseModel):
    id: str
    name: str
    file_type: str          # pdf | docx | csv
    size_bytes: int
    page_count: Optional[int] = None
    row_count: Optional[int] = None
    summary: Optional[str] = None
    uploaded_at: datetime
    chunk_count: int = 0
    status: str = "processing"   # processing | ready | error


class UploadResponse(BaseModel):
    success: bool
    document: DocumentMeta
    message: str


class QueryRequest(BaseModel):
    question: str
    doc_ids: list[str]           # which docs to search (empty = all)
    top_k: int = 5


class Citation(BaseModel):
    doc_id: str
    doc_name: str
    page: Optional[int] = None
    row: Optional[int] = None
    chunk: str
    score: float


class QueryResponse(BaseModel):
    answer: str
    citations: list[Citation]
    doc_ids_searched: list[str]
    question: str


class AuditEntry(BaseModel):
    id: str
    question: str
    answer_preview: str
    doc_ids: list[str]
    doc_names: list[str]
    timestamp: datetime
    citation_count: int


class AnomalyResult(BaseModel):
    doc_id: str
    doc_name: str
    anomalies: list[dict]        # [{col, row, value, reason}]
    summary: str


class AlertConfig(BaseModel):
    doc_id: str
    keywords: list[str]          # ["expiry", "deadline", "renewal"]
    notify_days_before: int = 30


class DocumentSummary(BaseModel):
    doc_id: str
    summary: str
    key_points: list[str]
    detected_type: str           # contract | financial | general
