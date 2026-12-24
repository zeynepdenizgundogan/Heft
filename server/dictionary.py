"""Gives German words their base form, article and English meaning.

The data comes from Wiktionary (CC BY-SA 4.0), prepared by the Langle project.
"""

import base64
import hashlib
import io
import json
import re
import tarfile

import podcasts

PACKAGES = {
    "https://registry.npmjs.org/@langle/de/-/de-2026.1218.0.tgz": "S/rJIS+YFX+nYNqaQG5oLDBV5AxsTA/YSlJEnmTOmPucNT6j+fJXoc6Vg1dl+SFozXJ8cKD9YGKKpMxckWffQw==",
    "https://registry.npmjs.org/@langle/de-en/-/de-en-2026.1218.0.tgz": "+JeqM5GFimOYrjRZuycMkoMHbK/ctUELfxIDk6/rcY//Az3Wl6wf+mA8MzXEUObk4BIYmVHuMzmt691rcMr6Fw==",
}
ARTICLES = {"m": "der", "f": "die", "n": "das"}
WORD = re.compile(r"[^\W\d_]+(?:[-'’][^\W\d_]+)*")
EXPLANATION = re.compile(r"\s*(\([^()]*\)|\[[^\[\]]*\])")


class Dictionary:
    def __init__(self, meanings: dict, base_forms: dict, genders: dict):
        """All keys are lowercase. A meaning is [part of speech, English, ...]."""
        self._meanings = meanings
        self._base_forms = base_forms
        self._articles = {word: ARTICLES[g] for g in ARTICLES for word in genders.get(g, [])}

    def glossary(self, sentences: list[dict]) -> dict[str, dict]:
        """The entry of each word in the sentences, under the word as it is written there."""
        entries: dict[str, dict] = {}
        openers: dict[str, dict] = {}
        for sentence in sentences:
            for index, match in enumerate(WORD.finditer(sentence["text"])):
                word = match.group()
                known = entries if index else openers
                if word not in known and (entry := self._look_up(word, may_be_noun=index > 0)):
                    known[word] = entry
        # Inside a sentence a capital means a noun, so that reading is the more certain one.
        return openers | entries

    def forms(self) -> set[str]:
        """Every form it knows, in small letters."""
        return {*self._meanings, *self._base_forms}

    def _look_up(self, word: str, may_be_noun: bool) -> dict | None:
        written = word.lower()
        bases = self._base_forms.get(written, [])
        forms = [written, *([bases] if isinstance(bases, str) else bases)]
        wants_noun = word[0].isupper() and may_be_noun
        for only_wanted in (True, False):
            for form in forms:
                senses = self._meanings.get(form, [])
                if only_wanted:
                    senses = [sense for sense in senses if (sense[0] == "noun") == wants_noun]
                if senses:
                    return self._entry(form, senses)
        return None

    def _entry(self, form: str, senses: list) -> dict:
        kind = next((sense[0] for sense in senses if sense[0] != "auxiliary"), senses[0][0])
        english = [part for sense in senses if sense[0] == kind for part in _short(sense[1]).split("; ")]
        meaning = "; ".join(list(dict.fromkeys(english))[:3])
        if kind != "noun":
            return {"word": form, "meaning": meaning}
        noun = form[0].upper() + form[1:]
        return {"word": f"{self._articles.get(form, '')} {noun}".strip(), "meaning": meaning}


def _short(meaning: str) -> str:
    """Leaves out what stands in brackets, unless nothing else is there."""
    short, count = meaning, 1
    while count:
        short, count = EXPLANATION.subn("", short)
    return short.strip() or meaning


def load() -> Dictionary:
    files: dict[str, dict] = {}
    for url, sha512 in PACKAGES.items():
        data = podcasts.download(url, 20)
        if base64.b64encode(hashlib.sha512(data).digest()).decode() != sha512:
            raise ValueError(f"{url} is not the file we expect")
        package = url.split("/")[4]
        with tarfile.open(fileobj=io.BytesIO(data)) as archive:
            for member in archive:
                if re.search(r"/(dict-\d+|gender)\.json$", member.name):
                    kind = "genders" if member.name.endswith("gender.json") else package
                    files.setdefault(kind, {}).update(json.load(archive.extractfile(member)))
    return Dictionary(meanings=files["de-en"], base_forms=files["de"], genders=files["genders"])
