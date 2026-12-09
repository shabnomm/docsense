from eval import metrics


def test_first_relevant_rank_normalises_whitespace():
    texts = ["nothing here", "fee of USD\n4,500 per month"]
    assert metrics.first_relevant_rank(texts, "fee of usd 4,500") == 2
    assert metrics.first_relevant_rank(texts, "missing span") is None


def test_retrieval_summary():
    s = metrics.retrieval_summary([1, 2, None, 5], k=5)
    assert s["hit@1"] == 0.25
    assert s["hit@5"] == 0.75
    assert abs(s["mrr"] - (1 + 0.5 + 0.2) / 4) < 1e-9


def test_citation_check():
    texts = ["uptime 99.5%", "fees"]
    ok = metrics.citation_check("Uptime is 99.5% [Source 1].", texts, "uptime 99.5%")
    assert ok == {"has_citation": True, "all_in_range": True, "cites_evidence": True}
    bad = metrics.citation_check("Uptime is 99.5% [Source 3].", texts, "uptime 99.5%")
    assert bad["all_in_range"] is False and bad["cites_evidence"] is False
    none = metrics.citation_check("Uptime is 99.5%.", texts, "uptime 99.5%")
    assert none["has_citation"] is False


def test_cited_indices_grouped():
    assert metrics.cited_indices("x [Source 1, 3] y [source 2]") == [1, 3, 2]


def test_refusal_and_keywords():
    assert metrics.is_refusal("The address is not mentioned in the excerpts.")
    assert not metrics.is_refusal("It is 24 months [Source 1].")
    assert metrics.keywords_present("Notice of 90 days", ["90"])
