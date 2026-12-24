"""The meanings of a German word, and which cases and prepositions it takes, from Wiktionary."""

import re

MOST = 5
# What a B1 learner should not see first.
UNUSUAL = {
    "archaic", "obsolete", "dated", "rare", "historical", "dialectal", "regional", "vulgar", "slang", "poetic",
    "auxiliary", "Austria", "Switzerland", "Southern-Germany", "Northern-Germany",
}
OTHER_FORM = {"form-of", "alt-of", "alternative", "misspelling", "abbreviation"}
CASES = ("accusative", "dative", "genitive")
PREPOSITION = re.compile(r"([a-zäöüß]+) \(\+ (accusative|dative|genitive)")
QUOTED = re.compile(r"‘[^’]*’")
QUALIFIED = re.compile(r"^\s*\([^+)]*\)")


def senses(kind: str, found: list[dict]) -> list[dict]:
    """The usual meanings first. The same meaning only once."""
    kept: dict[str, tuple[bool, dict]] = {}
    for sense in found:
        tags = set(sense.get("tags", []))
        if tags & OTHER_FORM or not sense.get("glosses"):
            continue
        # The last gloss is the exact one, but it may be only about cases.
        glosses = [re.sub(r"\s*\[with [^\]]*\]", "", gloss).strip() for gloss in sense["glosses"]]
        meaning = next((gloss for gloss in reversed(glosses) if gloss), None)
        if not meaning:
            continue
        entry = {"meaning": meaning}
        label = " ".join(sense.get("raw_glosses", []))
        # "Rarely transitive" does not make the meaning rare.
        if "rarely" in label:
            tags -= {"rare"}
        if rules := grammar(kind, sense):
            entry["grammar"] = rules
        known = kept.setdefault(meaning, (bool(tags & UNUSUAL), entry))[1]
        if rules:
            known.setdefault("grammar", rules)
    return [entry for _, entry in sorted(kept.values(), key=lambda item: item[0])][:MOST]


def grammar(kind: str, sense: dict) -> list[str]:
    """Such as "reflexive", "dative" and "auf + accusative". Only what the dictionary says."""
    tags = set(sense.get("tags", []))
    rarely = "rarely transitive" in " ".join(sense.get("raw_glosses", []))
    rules = []
    if kind == "verb" and "reflexive" in tags:
        rules.append("reflexive (dative)" if "dative" in tags else "reflexive")
    noted = [rule for note in sense.get("info_templates", []) for rule in _in_note(note.get("expansion", ""))]
    if kind == "verb" and tags & {"transitive", "ditransitive"} and "accusative" not in noted and not rarely:
        noted.insert(0, "accusative")
    return list(dict.fromkeys(rules + noted))


def _in_note(note: str) -> list[str]:
    """Reads "[with dative ‘someone’ and bei (+ dative) ‘with’]"."""
    if not note.startswith("[with "):
        return []
    rules = []
    for part in re.split(r" and | or |, ", QUOTED.sub("", note.removeprefix("[with ").removesuffix("]"))):
        # "(rare) genitive" and "(Switzerland) dative" are not worth learning.
        if QUALIFIED.match(part):
            continue
        if preposition := PREPOSITION.search(part):
            rules.append(f"{preposition[1]} + {preposition[2]}")
        elif part.strip().split(" ")[0] in CASES:
            rules.append(part.strip().split(" ")[0])
    return rules
