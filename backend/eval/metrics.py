"""Pure metric helpers for the DocSense evaluation (no model or network needed)."""
import re

REFUSAL_PATTERNS = (
    "not found", "not mentioned", "does not mention", "doesn't mention",
    "not specified", "not provided", "not stated", "no information",
    "cannot find", "can't find", "not contain", "does not include",
)


def first_relevant_rank(retrieved_texts: list[str], evidence: str) -> int | None:
    """1-based rank of the first retrieved chunk containing the evidence span, else None."""
    needle = _norm(evidence)
    for rank, text in enumerate(retrieved_texts, 1):
        if needle in _norm(text):
            return rank
    return None


def retrieval_summary(ranks: list[int | None], k: int) -> dict:
    n = len(ranks)
    if n == 0:
        return {"n": 0, "hit@1": 0.0, f"hit@{k}": 0.0, "mrr": 0.0}
    return {
        "n": n,
        "hit@1": sum(1 for r in ranks if r == 1) / n,
        f"hit@{k}": sum(1 for r in ranks if r is not None and r <= k) / n,
        "mrr": sum(1.0 / r for r in ranks if r) / n,
    }


def cited_indices(answer: str) -> list[int]:
    """Source numbers cited inline as [Source N] (also handles [Source 1, 2])."""
    out = []
    for group in re.findall(r"\[Source\s+([\d,\s]+)\]", answer, flags=re.I):
        out.extend(int(x) for x in re.findall(r"\d+", group))
    return out


def citation_check(answer: str, retrieved_texts: list[str], evidence: str) -> dict:
    """Are citations present, in range, and does at least one cited chunk hold the evidence?"""
    idx = cited_indices(answer)
    in_range = [i for i in idx if 1 <= i <= len(retrieved_texts)]
    supported = any(_norm(evidence) in _norm(retrieved_texts[i - 1]) for i in in_range)
    return {
        "has_citation": bool(idx),
        "all_in_range": bool(idx) and len(in_range) == len(idx),
        "cites_evidence": supported,
    }


def keywords_present(answer: str, keywords: list[str]) -> bool:
    a = answer.lower()
    return all(k.lower() in a for k in keywords)


def is_refusal(answer: str) -> bool:
    a = answer.lower()
    return any(p in a for p in REFUSAL_PATTERNS)


def _norm(s: str) -> str:
    return re.sub(r"\s+", " ", s).strip().lower()
