"""Makes `worker/dictionary/forms/all.json`, from which the app makes the glossary of a new book.

    python3 tools/dictionary/forms.py

It has every form of the German words, such as "ging", with its base form, article and short meaning. The data
is that of the podcast helper (Wiktionary, CC BY-SA 4.0), so a word means the same in a book and in an episode.
"""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).parents[2]
sys.path.insert(0, str(ROOT / "server"))

from dictionary import WORD, Dictionary, load  # noqa: E402

OUT = ROOT / "worker" / "dictionary" / "forms" / "all.json"


def table(dictionary: Dictionary, forms: list[str]) -> dict:
    """`forms` gives the place in `words`. Two places are for the form with a small letter, and with a capital."""
    written = [form for form in forms if WORD.fullmatch(form)]
    # The first word of a sentence always has a capital, which says nothing. So the forms come after another word.
    text = " ".join(["x", *(spelling for form in written for spelling in (form, _capital(form)))])
    glossary = dictionary.glossary([{"text": text}])
    places: dict[tuple, int] = {}
    found: dict[str, int | list[int]] = {}
    for form in written:
        entries = [glossary[spelling] for spelling in (form, _capital(form)) if spelling in glossary]
        both = [places.setdefault((entry["word"], entry["meaning"]), len(places)) for entry in entries]
        if both:
            found[form] = both if len(set(both)) > 1 else both[0]
    return {"words": [list(word) for word in places], "forms": found}


def _capital(form: str) -> str:
    return form[0].upper() + form[1:]


def main() -> None:
    dictionary = load()
    made = table(dictionary, sorted({*dictionary.forms()}))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(made, ensure_ascii=False, separators=(",", ":")))
    print(len(made["forms"]), "forms of", len(made["words"]), "words")


if __name__ == "__main__":
    main()
