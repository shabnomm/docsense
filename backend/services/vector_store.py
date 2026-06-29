"""
Vector store service.
Each document gets its own FAISS index stored at:
  {VECTOR_DIR}/{doc_id}/index.faiss
  {VECTOR_DIR}/{doc_id}/chunks.json
"""

import json
from pathlib import Path

import faiss
import numpy as np
from sentence_transformers import SentenceTransformer

from config import get_settings

settings = get_settings()
_model = SentenceTransformer("all-MiniLM-L6-v2")  # auto-download ~80MB first time
DIM = 384  # MiniLM output dimension

def _index_path(doc_id: str) -> Path:
    p = Path(settings.vector_dir) / doc_id
    p.mkdir(parents=True, exist_ok=True)
    return p

def embed_texts(texts: list[str]) -> np.ndarray:
    vecs = _model.encode(texts, normalize_embeddings=True)
    return np.array(vecs, dtype="float32")


def build_index(doc_id: str, chunks: list[dict]) -> None:
    """Build and save FAISS index for a document."""
    texts = [c["text"] for c in chunks]
    vectors = embed_texts(texts)

    index = faiss.IndexFlatIP(DIM)   # Inner Product = cosine on normalised vecs
    faiss.normalize_L2(vectors)
    index.add(vectors)

    base = _index_path(doc_id)
    faiss.write_index(index, str(base / "index.faiss"))
    with open(base / "chunks.json", "w") as f:
        json.dump(chunks, f, ensure_ascii=False)


def search(
    doc_ids: list[str],
    question: str,
    top_k: int = 5,
) -> list[dict]:
    """
    Search across one or more doc indexes.
    Returns top_k chunks sorted by score.
    """
    q_vec = embed_texts([question])
    faiss.normalize_L2(q_vec)

    results = []
    for doc_id in doc_ids:
        base = _index_path(doc_id)
        idx_file = base / "index.faiss"
        chunks_file = base / "chunks.json"
        if not idx_file.exists():
            continue

        index = faiss.read_index(str(idx_file))
        with open(chunks_file) as f:
            chunks = json.load(f)

        k = min(top_k, index.ntotal)
        scores, indices = index.search(q_vec, k)

        for score, i in zip(scores[0], indices[0]):
            if i == -1:
                continue
            chunk = chunks[i].copy()
            chunk["score"] = float(score)
            results.append(chunk)

    # Sort globally by score, return top_k
    results.sort(key=lambda x: x["score"], reverse=True)
    return results[:top_k]


def index_exists(doc_id: str) -> bool:
    return (_index_path(doc_id) / "index.faiss").exists()


def delete_index(doc_id: str) -> None:
    import shutil
    base = _index_path(doc_id)
    if base.exists():
        shutil.rmtree(base)
