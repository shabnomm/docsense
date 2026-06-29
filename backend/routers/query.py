from fastapi import APIRouter, HTTPException
from models.schemas import QueryRequest, QueryResponse, Citation
from services import vector_store, llm, store
from config import get_settings

router = APIRouter(prefix="/query", tags=["query"])
settings = get_settings()


@router.post("/", response_model=QueryResponse)
async def query_documents(req: QueryRequest):
    if not req.question.strip():
        raise HTTPException(400, "Question cannot be empty")

    # Determine which docs to search
    all_docs = store.list_documents()
    if req.doc_ids:
        doc_ids = [d for d in req.doc_ids if store.get_document(d)]
    else:
        # Search all ready documents
        doc_ids = [d.id for d in all_docs if d.status == "ready"]

    if not doc_ids:
        raise HTTPException(404, "No indexed documents found. Please upload and wait for indexing.")

    # Retrieve relevant chunks
    chunks = vector_store.search(doc_ids, req.question, top_k=req.top_k)
    if not chunks:
        raise HTTPException(404, "No relevant content found for your question.")

    # Generate answer
    answer = llm.answer_with_citations(req.question, chunks)

    # Build citations
    citations = []
    for c in chunks:
        citations.append(Citation(
            doc_id=c["doc_id"],
            doc_name=c["doc_name"],
            page=c.get("page"),
            row=c.get("row"),
            chunk=c["text"][:300] + ("..." if len(c["text"]) > 300 else ""),
            score=round(c["score"], 4),
        ))

    # Log to audit trail
    store.log_query(
        question=req.question,
        answer=answer,
        doc_ids=doc_ids,
        citation_count=len(citations),
    )

    return QueryResponse(
        answer=answer,
        citations=citations,
        doc_ids_searched=doc_ids,
        question=req.question,
    )
