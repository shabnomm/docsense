from fastapi import APIRouter, HTTPException
from services import llm, store

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/audit")
async def get_audit_log(limit: int = 50):
    entries = store.get_audit_log(limit=limit)
    return [e.model_dump() for e in entries]


@router.get("/alerts")
async def get_alerts(doc_id: str | None = None):
    alerts = store.get_alerts(doc_id=doc_id)
    return {"alerts": alerts, "count": len(alerts)}


@router.post("/anomalies/{doc_id}")
async def detect_anomalies(doc_id: str):
    doc = store.get_document(doc_id)
    if not doc:
        raise HTTPException(404, "Document not found")
    if doc.file_type != "csv":
        raise HTTPException(400, "Anomaly detection is only available for CSV files")

    chunks = store.get_chunks(doc_id)
    if not chunks:
        raise HTTPException(404, "Document chunks not found")

    result = llm.detect_anomalies(doc.name, chunks)
    return {
        "doc_id": doc_id,
        "doc_name": doc.name,
        "anomalies": result.get("anomalies", []),
        "summary": result.get("summary", ""),
        "count": len(result.get("anomalies", [])),
    }


@router.get("/summary/{doc_id}")
async def get_summary(doc_id: str):
    doc = store.get_document(doc_id)
    if not doc:
        raise HTTPException(404, "Document not found")

    chunks = store.get_chunks(doc_id)
    if not chunks:
        raise HTTPException(404, "Document not yet indexed")

    result = llm.generate_summary(doc.name, chunks)
    return {
        "doc_id": doc_id,
        "doc_name": doc.name,
        **result,
    }


@router.get("/stats")
async def get_stats():
    docs = store.list_documents()
    audit = store.get_audit_log(limit=1000)
    alerts = store.get_alerts()
    return {
        "total_documents": len(docs),
        "ready_documents": sum(1 for d in docs if d.status == "ready"),
        "total_queries": len(audit),
        "total_alerts": len(alerts),
        "doc_types": {
            "pdf": sum(1 for d in docs if d.file_type == "pdf"),
            "docx": sum(1 for d in docs if d.file_type == "docx"),
            "csv": sum(1 for d in docs if d.file_type == "csv"),
        },
    }
