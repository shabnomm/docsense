"""
DocSense evaluation: retrieval quality and (optionally) answer citation checks.

Runs the real pipeline pieces used by the API:
  same text splitter settings -> same embedding model (all-MiniLM-L6-v2) -> FAISS search.

Usage (from backend/):
    python -m eval.run_eval                 # retrieval only, no API key needed
    python -m eval.run_eval --with-llm      # also scores answers (needs GROQ_API_KEY)

Writes eval/results/latest.json and prints a summary table.
"""
import argparse
import json
import os
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
# Isolate the index from the app's real vector store, and allow retrieval-only runs without a key.
os.environ["VECTOR_DIR"] = tempfile.mkdtemp(prefix="docsense_eval_")
os.environ.setdefault("GROQ_API_KEY", "not-needed-for-retrieval")
sys.path.insert(0, str(HERE.parent))

from eval import metrics  # noqa: E402


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--k", type=int, default=3, help="top-k chunks to retrieve (the API default is 5; the fixture has only a few chunks, so 3 keeps the test meaningful)")
    ap.add_argument("--with-llm", action="store_true", help="also generate and score answers")
    args = ap.parse_args()

    from services import vector_store
    from services.parser import _splitter

    doc_path = HERE / "fixtures" / "service_agreement.txt"
    questions = json.loads((HERE / "questions.json").read_text())

    chunks = [
        {"text": t, "page": 1, "doc_id": "eval-doc", "doc_name": doc_path.name}
        for t in _splitter().split_text(doc_path.read_text())
    ]
    vector_store.build_index("eval-doc", chunks)

    llm = None
    if args.with_llm:
        if os.environ["GROQ_API_KEY"] == "not-needed-for-retrieval":
            print("--with-llm needs GROQ_API_KEY in the environment or backend/.env")
            return 2
        from services import llm as llm_mod
        llm = llm_mod

    rows, ranks = [], []
    for q in questions:
        hits = vector_store.search(["eval-doc"], q["question"], top_k=args.k)
        texts = [h["text"] for h in hits]
        row = {"id": q["id"], "question": q["question"]}
        if not q.get("unanswerable"):
            rank = metrics.first_relevant_rank(texts, q["evidence"])
            ranks.append(rank)
            row["rank"] = rank
        if llm:
            answer = llm.answer_with_citations(q["question"], hits)
            row["answer"] = answer
            if q.get("unanswerable"):
                row["refused"] = metrics.is_refusal(answer)
            else:
                row.update(metrics.citation_check(answer, texts, q["evidence"]))
                row["keywords_ok"] = metrics.keywords_present(answer, q["answer_keywords"])
        rows.append(row)

    summary = {"chunks": len(chunks), "k": args.k, "retrieval": metrics.retrieval_summary(ranks, args.k)}
    if llm:
        ans = [r for r in rows if "cites_evidence" in r]
        una = [r for r in rows if "refused" in r]
        frac = lambda key, rs: sum(1 for r in rs if r[key]) / len(rs) if rs else None
        summary["answers"] = {
            "n": len(ans),
            "has_citation": frac("has_citation", ans),
            "citations_in_range": frac("all_in_range", ans),
            "cites_supporting_chunk": frac("cites_evidence", ans),
            "keywords_correct": frac("keywords_ok", ans),
            "unanswerable_refused": frac("refused", una),
        }

    out = HERE / "results"
    out.mkdir(exist_ok=True)
    (out / "latest.json").write_text(json.dumps({"summary": summary, "rows": rows}, indent=2))

    print(f"Chunks indexed: {len(chunks)} | k = {args.k}")
    for key, val in summary["retrieval"].items():
        print(f"  retrieval {key:>8}: {val:.2f}" if isinstance(val, float) else f"  retrieval {key:>8}: {val}")
    for key, val in summary.get("answers", {}).items():
        print(f"  answers {key:>24}: {val:.2f}" if isinstance(val, float) else f"  answers {key:>24}: {val}")
    misses = [r["id"] for r in rows if "rank" in r and r["rank"] is None]
    if misses:
        print("  retrieval misses:", ", ".join(misses))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
