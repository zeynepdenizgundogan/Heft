"""Makes Heft's dictionary, the files in `worker/dictionary/`.

    python3 tools/dictionary/build.py de.jsonl.gz sentences.json

`de.jsonl.gz` has the German lines of https://kaikki.org/dictionary/rawdata.html (Wiktionary, CC BY-SA 4.0),
and `sentences.json` is a list of [German, English] from https://tatoeba.org (CC BY 2.0).
"""

import gzip
import json
import shutil
import sys
from collections import defaultdict
from pathlib import Path

from examples import Examples
from senses import senses

OUT = Path(__file__).parents[2] / "worker" / "dictionary"
# The server reads one file for each word, so files are small. `worker/src/dictionary.ts` has the same number.
FILES = 1024
KINDS = {
    "noun": "noun", "verb": "verb", "adj": "adjective", "adv": "adverb", "prep": "preposition", "conj": "conjunction",
    "pron": "pronoun", "det": "determiner", "article": "article", "num": "number", "intj": "interjection",
    "particle": "particle", "contraction": "contraction", "postp": "postposition", "prep_phrase": "phrase",
}

NOT_FORMS = {"table-tags", "inflection-template", "class", "auxiliary", "romanization"}


def file_of(word: str) -> int:
    """FNV-1a, which is short enough to write twice."""
    code = 0x811C9DC5
    for byte in word.encode():
        code = (code ^ byte) * 0x01000193 % 2**32
    return code % FILES


def read(path: str) -> tuple[dict, dict]:
    """The meanings of each word, and the base forms of each lowercase form."""
    found: dict[str, dict[str, list]] = defaultdict(lambda: defaultdict(list))
    lemmas: dict[str, set[str]] = defaultdict(set)
    with gzip.open(path, "rt") as lines:
        for line in lines:
            entry = json.loads(line)
            kind = KINDS.get(entry.get("pos"))
            if entry.get("lang_code") != "de" or not kind:
                continue
            word, meanings = entry["word"], senses(kind, entry.get("senses", []))
            if not meanings:
                continue
            known = found[word][kind]
            known += [sense for sense in meanings if sense["meaning"] not in {other["meaning"] for other in known}]
            lemmas[word.lower()].add(word)
            for form in entry.get("forms", []):
                # Some are about the table, such as the auxiliary verb.
                if " " not in form["form"] and not NOT_FORMS & set(form.get("tags", [])):
                    lemmas[form["form"].lower()].add(word)
    return found, lemmas


def main(words_path: str, sentences_path: str) -> None:
    found, lemmas = read(words_path)
    examples = Examples(json.loads(Path(sentences_path).read_text()), lemmas, set(found))
    files: list[dict] = [{} for _ in range(FILES)]
    for word in sorted(found):
        entry = [{"kind": kind, "senses": meanings[:5]} for kind, meanings in found[word].items()]
        for part in entry:
            examples.add(word, part["kind"], part["senses"], "preposition" in found[word])
        files[file_of(word)][word] = entry
    shutil.rmtree(OUT, ignore_errors=True)
    OUT.mkdir(parents=True)
    for number, words in enumerate(files):
        (OUT / f"{number}.json").write_text(json.dumps(words, ensure_ascii=False, separators=(",", ":")))
    print(len(found), "words")


if __name__ == "__main__":
    main(*sys.argv[1:])
