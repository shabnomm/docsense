import io
import uuid
import pandas as pd
from pathlib import Path
from datetime import datetime
from typing import Optional

from pypdf import PdfReader
from docx import Document as DocxDocument
from langchain.text_splitter import RecursiveCharacterTextSplitter

from config import get_settings
from models.schemas import DocumentMeta

settings = get_settings()


def _splitter():
    return RecursiveCharacterTextSplitter(
        chunk_size=settings.chunk_size,
        chunk_overlap=settings.chunk_overlap,
        separators=["\n\n", "\n", ". ", " ", ""],
    )


def parse_pdf(file_bytes: bytes, filename: str) -> tuple[list[dict], DocumentMeta]:
    """Parse PDF → list of {text, page, doc_id, doc_name} chunks + metadata."""
    reader = PdfReader(io.BytesIO(file_bytes))
    doc_id = str(uuid.uuid4())
    pages_text = []

    for i, page in enumerate(reader.pages, 1):
        text = page.extract_text() or ""
        if text.strip():
            pages_text.append({"text": text, "page": i})

    splitter = _splitter()
    chunks = []
    for pt in pages_text:
        for chunk in splitter.split_text(pt["text"]):
            chunks.append({
                "text": chunk,
                "page": pt["page"],
                "doc_id": doc_id,
                "doc_name": filename,
            })

    meta = DocumentMeta(
        id=doc_id,
        name=filename,
        file_type="pdf",
        size_bytes=len(file_bytes),
        page_count=len(reader.pages),
        uploaded_at=datetime.utcnow(),
        chunk_count=len(chunks),
        status="ready",
    )
    return chunks, meta


def parse_docx(file_bytes: bytes, filename: str) -> tuple[list[dict], DocumentMeta]:
    """Parse DOCX → chunks with paragraph-level tracking."""
    doc_id = str(uuid.uuid4())
    docx = DocxDocument(io.BytesIO(file_bytes))
    full_text = "\n".join(p.text for p in docx.paragraphs if p.text.strip())

    splitter = _splitter()
    raw_chunks = splitter.split_text(full_text)
    chunks = [
        {"text": c, "page": None, "doc_id": doc_id, "doc_name": filename}
        for c in raw_chunks
    ]

    meta = DocumentMeta(
        id=doc_id,
        name=filename,
        file_type="docx",
        size_bytes=len(file_bytes),
        page_count=len(docx.paragraphs),
        uploaded_at=datetime.utcnow(),
        chunk_count=len(chunks),
        status="ready",
    )
    return chunks, meta


def parse_csv(file_bytes: bytes, filename: str) -> tuple[list[dict], DocumentMeta]:
    """Parse CSV → text chunks with row tracking for citation."""
    doc_id = str(uuid.uuid4())
    df = pd.read_csv(io.BytesIO(file_bytes))
    chunks = []

    # Chunk by row groups (every 20 rows = 1 chunk)
    group_size = 20
    for start in range(0, len(df), group_size):
        group = df.iloc[start:start + group_size]
        text = group.to_string(index=True)
        chunks.append({
            "text": f"Rows {start}–{start + len(group) - 1}:\n{text}",
            "page": None,
            "row": start,
            "doc_id": doc_id,
            "doc_name": filename,
        })

    meta = DocumentMeta(
        id=doc_id,
        name=filename,
        file_type="csv",
        size_bytes=len(file_bytes),
        row_count=len(df),
        uploaded_at=datetime.utcnow(),
        chunk_count=len(chunks),
        status="ready",
    )
    return chunks, meta


def parse_file(
    file_bytes: bytes,
    filename: str,
    content_type: str,
) -> tuple[list[dict], DocumentMeta]:
    ext = Path(filename).suffix.lower()
    if ext == ".pdf":
        return parse_pdf(file_bytes, filename)
    elif ext == ".docx":
        return parse_docx(file_bytes, filename)
    elif ext == ".csv":
        return parse_csv(file_bytes, filename)
    else:
        raise ValueError(f"Unsupported file type: {ext}")
