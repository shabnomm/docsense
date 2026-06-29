from fastapi import APIRouter, UploadFile, File, HTTPException, BackgroundTasks
from models.schemas import UploadResponse
from services import parser, vector_store, llm, store
from config import get_settings

router = APIRouter(prefix="/documents", tags=["documents"])
settings = get_settings()

MAX_BYTES = settings.max_upload_mb * 1024 * 1024
ALLOWED_TYPES = {".pdf", ".docx", ".csv"}


async def _process_document(doc_id: str) -> None:
    chunks = store.get_chunks(doc_id)
    if not chunks:
        return

    # Build FAISS index first
    try:
        vector_store.build_index(doc_id, chunks)
    except Exception as e:
        print(f"[ERROR] Index build failed: {e}")

    # Mark ready immediately after indexing
    doc = store.get_document(doc_id)
    if doc:
        doc.status = "ready"
        store.save_document(doc)

    # Summary + alerts (non-blocking)
    try:
        doc = store.get_document(doc_id)
        if doc:
            result = llm.generate_summary(doc.name, chunks)
            store.update_summary(doc_id, result.get("summary", ""))
            if doc.file_type != "csv":
                alerts = llm.extract_alerts(doc.name, chunks)
                store.save_alerts(doc_id, alerts)
    except Exception as e:
        print(f"[ERROR] Summary/alerts failed: {e}")


@router.post("/upload", response_model=UploadResponse)
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
):
    from pathlib import Path
    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_TYPES:
        raise HTTPException(400, f"Unsupported file type: {ext}. Allowed: PDF, DOCX, CSV")

    file_bytes = await file.read()
    if len(file_bytes) > MAX_BYTES:
        raise HTTPException(413, f"File too large. Max {settings.max_upload_mb}MB")

    try:
        chunks, meta = parser.parse_file(file_bytes, file.filename, file.content_type)
    except Exception as e:
        raise HTTPException(422, f"Could not parse file: {str(e)}")

    meta.status = "processing"
    store.save_document(meta)
    store.save_chunks(meta.id, chunks)

    background_tasks.add_task(_process_document, meta.id)

    return UploadResponse(
        success=True,
        document=meta,
        message=f"Uploaded {file.filename}. Indexing in progress...",
    )


@router.get("/", response_model=list)
async def list_documents():
    return [d.model_dump() for d in store.list_documents()]


@router.get("/{doc_id}")
async def get_document(doc_id: str):
    doc = store.get_document(doc_id)
    if not doc:
        raise HTTPException(404, "Document not found")
    return doc.model_dump()


@router.delete("/{doc_id}")
async def delete_document(doc_id: str):
    try:
        vector_store.delete_index(doc_id)
    except Exception as e:
        print(f"[WARN] Index delete failed: {e}")

    if not store.delete_document(doc_id):
        raise HTTPException(404, "Document not found")

    return {"success": True, "message": "Document deleted"}