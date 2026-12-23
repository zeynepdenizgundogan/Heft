"""Turns the timed phrases speech recognition returns into sentences."""

import re

SENTENCE_END = re.compile(r"[.?!…][“”\"»«)]*$")
# "24. Dezember", "z. B.", "Dr. Weiß": a full stop that doesn't end the sentence.
NOT_AN_END = re.compile(r"^[„\"(]*(\d{1,2}|\w|Dr|Prof|Nr|St|bzw|ca|usw|etc|vgl|evtl|inkl|Mio|Mrd)\.$")


def to_sentences(phrases: list[dict]) -> list[dict]:
    sentences: list[dict] = []
    is_open = False
    for word in (word for phrase in phrases for word in _words(phrase)):
        if is_open:
            sentences[-1]["text"] += f" {word['text']}"
            sentences[-1]["end"] = word["end"]
        else:
            sentences.append(word)
        is_open = not SENTENCE_END.search(word["text"]) or bool(NOT_AN_END.match(word["text"]))
    return sentences


def _words(phrase: dict) -> list[dict]:
    """Guesses each word's time from its place in the phrase. A phrase lasts a few seconds at most."""
    text = phrase["text"].strip()
    second_per_letter = (phrase["end"] - phrase["start"]) / max(1, len(text))
    return [
        {
            "start": round(phrase["start"] + match.start() * second_per_letter, 2),
            "end": round(phrase["start"] + match.end() * second_per_letter, 2),
            "text": match.group(),
        }
        for match in re.finditer(r"\S+", text)
    ]
