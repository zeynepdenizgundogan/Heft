"""Turns the pieces speech recognition returns into sentences with a start and an end."""

ENDINGS = (".", "?", "!", "…", ".“", "?“", "!“", '."', '?"', '!"')


def to_sentences(pieces: list[dict]) -> list[dict]:
    sentences: list[dict] = []
    is_open = False
    for piece in pieces:
        text = piece["text"].strip()
        if not text:
            continue
        start, end = piece["timestamp"]
        end = start if end is None else end
        if is_open:
            sentences[-1]["text"] += f" {text}"
            sentences[-1]["end"] = end
        else:
            sentences.append({"start": start, "end": end, "text": text})
        is_open = not text.endswith(ENDINGS)
    return sentences
