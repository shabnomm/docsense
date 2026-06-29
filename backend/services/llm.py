import json
from groq import Groq
from config import get_settings

settings = get_settings()
_client = Groq(api_key=settings.groq_api_key)


def _chat(system: str, user: str, temperature: float = 0.2) -> str:
    resp = _client.chat.completions.create(
        model=settings.groq_model,
        temperature=temperature,
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
    )
    return resp.choices[0].message.content.strip()


def answer_with_citations(question: str, chunks: list[dict]) -> str:
    context_parts = []
    for i, c in enumerate(chunks, 1):
        loc = f"Page {c['page']}" if c.get("page") else f"Row {c.get('row', '?')}"
        context_parts.append(f"[Source {i} — {c['doc_name']} | {loc}]\n{c['text']}")
    context = "\n\n---\n\n".join(context_parts)

    system = """You are DocSense, a precise document intelligence assistant.
You answer questions strictly based on the provided document excerpts.
Always cite your sources using [Source N] notation inline.
If the answer is not found in the excerpts, say so clearly.
Be concise but complete. Do not hallucinate."""

    user = f"""Document excerpts:
{context}

Question: {question}

Answer (cite sources inline):"""

    return _chat(system, user)


def generate_summary(doc_name: str, chunks: list[dict]) -> dict:
    sample = "\n\n".join(c["text"] for c in chunks[:10])

    system = """You are a document analyst. Respond ONLY with valid JSON.
No markdown, no explanation, just the JSON object."""

    user = f"""Analyze this document excerpt from "{doc_name}" and return JSON:
{{"summary": "2-3 sentence TL;DR", "key_points": ["point 1", "point 2", "point 3"], "detected_type": "contract | financial | report | data | general"}}

Document excerpt:
{sample}"""

    raw = _chat(system, user, temperature=0.1)
    clean = raw.strip().lstrip("```json").lstrip("```").rstrip("```").strip()
    try:
        return json.loads(clean)
    except json.JSONDecodeError:
        return {"summary": raw[:300], "key_points": [], "detected_type": "general"}


def detect_anomalies(doc_name: str, chunks: list[dict]) -> dict:
    data_text = "\n\n".join(c["text"] for c in chunks[:15])

    system = "You are a financial data analyst. Respond ONLY with valid JSON. No markdown, no code blocks, no explanation."

    user = f"""Analyze this CSV data from "{doc_name}" for anomalies.
Look for: outliers, missing values, negative amounts, suspicious entries, unusual patterns.

Respond ONLY with this exact JSON structure:
{{"anomalies": [{{"row": "14", "column": "Amount", "value": "89500.00", "reason": "Extremely high amount"}}], "summary": "Brief assessment."}}

Data to analyze:
{data_text}"""

    raw = _chat(system, user, temperature=0.0)
    print(f"[DEBUG] Anomaly response: {raw[:200]}")
    clean = raw.strip().lstrip("```json").lstrip("```").rstrip("```").strip()
    try:
        return json.loads(clean)
    except json.JSONDecodeError:
        print(f"[DEBUG] Parse failed: {clean[:200]}")
        return {"anomalies": [], "summary": "Could not parse anomaly results."}


def extract_alerts(doc_name: str, chunks: list[dict]) -> list[dict]:
    sample = "\n\n".join(c["text"] for c in chunks[:12])

    system = """You are a contract analyst. Respond ONLY with valid JSON."""

    user = f"""Extract all time-sensitive items from this document: "{doc_name}".
Look for: expiry dates, renewal windows, deadlines, notice periods, payment due dates.

Return JSON array only:
[{{"type": "expiry | deadline | renewal | payment | notice", "description": "what this relates to", "date_text": "date as written", "urgency": "high | medium | low"}}]

If none found, return [].

Document:
{sample}"""

    raw = _chat(system, user, temperature=0.1)
    clean = raw.strip().lstrip("```json").lstrip("```").rstrip("```").strip()
    try:
        result = json.loads(clean)
        return result if isinstance(result, list) else []
    except json.JSONDecodeError:
        return []