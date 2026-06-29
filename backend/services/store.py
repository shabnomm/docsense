"""
Simple in-memory document registry.
In production: replace with PostgreSQL / Supabase.
"""

from models.schemas import DocumentMeta, AuditEntry
from typing import Optional
from datetime import datetime
import uuid

# In-memory stores
_documents: dict[str, DocumentMeta] = {}
_audit_log: list[AuditEntry] = []
_alerts: dict[str, list[dict]] = {}    # doc_id → list of alert dicts
_chunks_cache: dict[str, list[dict]] = {}  # doc_id → chunks (for anomaly/alert)


def save_document(meta: DocumentMeta) -> None:
    _documents[meta.id] = meta


def get_document(doc_id: str) -> Optional[DocumentMeta]:
    return _documents.get(doc_id)


def list_documents() -> list[DocumentMeta]:
    return sorted(_documents.values(), key=lambda d: d.uploaded_at, reverse=True)


def delete_document(doc_id: str) -> bool:
    if doc_id in _documents:
        del _documents[doc_id]
        _chunks_cache.pop(doc_id, None)
        _alerts.pop(doc_id, None)
        return True
    return False


def update_summary(doc_id: str, summary: str) -> None:
    if doc_id in _documents:
        _documents[doc_id].summary = summary


def save_chunks(doc_id: str, chunks: list[dict]) -> None:
    _chunks_cache[doc_id] = chunks


def get_chunks(doc_id: str) -> list[dict]:
    return _chunks_cache.get(doc_id, [])


def log_query(
    question: str,
    answer: str,
    doc_ids: list[str],
    citation_count: int,
) -> AuditEntry:
    doc_names = [
        _documents[d].name for d in doc_ids if d in _documents
    ]
    entry = AuditEntry(
        id=str(uuid.uuid4()),
        question=question,
        answer_preview=answer[:200] + ("..." if len(answer) > 200 else ""),
        doc_ids=doc_ids,
        doc_names=doc_names,
        timestamp=datetime.utcnow(),
        citation_count=citation_count,
    )
    _audit_log.append(entry)
    return entry


def get_audit_log(limit: int = 50) -> list[AuditEntry]:
    return list(reversed(_audit_log))[:limit]


def save_alerts(doc_id: str, alerts: list[dict]) -> None:
    _alerts[doc_id] = alerts


def get_alerts(doc_id: Optional[str] = None) -> list[dict]:
    if doc_id:
        return _alerts.get(doc_id, [])
    # Return all alerts with doc_name enriched
    all_alerts = []
    for did, items in _alerts.items():
        doc = _documents.get(did)
        for item in items:
            all_alerts.append({**item, "doc_id": did, "doc_name": doc.name if doc else did})
    return all_alerts
