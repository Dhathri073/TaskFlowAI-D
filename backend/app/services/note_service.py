"""Note summarisation and action-item extraction (heuristic, LLM-optional)."""
import re

ACTION_VERBS = re.compile(
    r"\b(?:will|must|should|shall|needs? to|has to|have to|need to)\b",
    re.IGNORECASE,
)

STOPWORDS = {
    "the", "a", "an", "and", "or", "but", "to", "of", "in", "on", "for", "with",
    "is", "are", "was", "were", "be", "been", "it", "this", "that", "as", "at",
    "by", "from", "will", "we", "i", "you", "he", "she", "they", "our", "their",
    "my", "your", "not", "no", "so", "if", "then", "than", "about", "there",
}


def _sentences(text: str) -> list[str]:
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+|\n+", text) if s.strip()]


def _words(sentence: str) -> list[str]:
    return [
        w for w in re.findall(r"[A-Za-z][A-Za-z'-]*", sentence.lower())
        if w not in STOPWORDS
    ]


def _score(sentence: str) -> float:
    """Simple extractive score: keyword density + cue phrases + length."""
    words = _words(sentence)
    if not words:
        return 0.0
    score = len(words) * 0.3
    lowered = sentence.lower()
    for cue, weight in (
        ("decided", 3), ("decision", 3), ("must", 2.5), ("deadline", 3),
        ("by friday", 2.5), ("by monday", 2.5), ("important", 2),
        ("agreed", 2.5), ("action", 3), ("due", 2.5), ("assign", 2.5),
        ("goal", 2), ("target", 2), ("next", 1.5), ("priority", 2.5),
    ):
        if cue in lowered:
            score += weight
    numbers = len(re.findall(r"\d", lowered))
    score += min(numbers, 4) * 0.5
    return score


def extract_action_items(text: str) -> list[str]:
    """Find action-item-like statements.

    A sentence qualifies when it contains a commitment verb (will/must/
    should/needs to) or an explicit action/todo label. Everything returned
    is verbatim from the user's own notes.
    """
    found: list[str] = []
    seen: set[str] = set()

    def add(item: str) -> None:
        item = item.strip().rstrip(".,;:")
        if len(item) >= 6 and item.lower() not in seen:
            seen.add(item.lower())
            found.append(item[0].upper() + item[1:])

    for sentence in _sentences(text):
        if ACTION_VERBS.search(sentence):
            add(sentence)

    for line in text.splitlines():
        stripped = line.strip()
        if re.match(r"(?:action|todo|next step|follow[- ]up)\b", stripped, re.IGNORECASE):
            cleaned = re.sub(
                r"^(?:action|todo|next step|follow[- ]up)\s*(?:item)?s?\s*[:\-]?\s*",
                "", stripped, flags=re.IGNORECASE,
            )
            if len(cleaned) >= 6:
                add(cleaned)
        elif stripped.startswith(("-", "*", "•")) and ACTION_VERBS.search(stripped):
            add(stripped.lstrip("-*• "))

    return found[:10]


def summarise(text: str, max_sentences: int = 5) -> dict:
    """Extractive summary + key points. Facts come only from the user's text."""
    sentences = _sentences(text)
    if not sentences:
        return {"summary": "", "key_points": [], "action_items": []}
    ranked = sorted(sentences, key=_score, reverse=True)
    summary_sentences = sorted(
        ranked[:max_sentences], key=lambda s: sentences.index(s)
    )
    summary = " ".join(summary_sentences)
    key_points = [s[:160] for s in ranked[: min(8, len(ranked))]]
    action_items = extract_action_items(text)
    return {
        "summary": summary,
        "key_points": key_points,
        "action_items": action_items,
    }
