"""Finds an easy sentence, with its English, for each meaning of a word."""

import re
from collections import Counter, defaultdict
from functools import cache

WORD = re.compile(r"\w+(?:[-'’]\w+)*|[^\w\s]")
LENGTH = range(3, 11)
LOOK_AT = 400
REFLEXIVE = {"mich", "dich", "sich", "uns", "euch", "mir", "dir"}
# Forms such as "im" and "ans" have the preposition inside.
SHORT_FORMS = {"im": "in", "ins": "in", "am": "an", "ans": "an", "beim": "bei", "vom": "von", "zum": "zu", "zur": "zu"}
NOT_THE_MEANING = set(
    "to be a an the of or and in on at for with by from as is are it that this one's one oneself someone something "
    "somebody etc e.g i.e used have has do make get take not sth sb into out up off about usually especially more very".split()
)
NOT_FOR_LEARNING = re.compile(r"\b(sex|porn|fuck|shit|rape|suicide|kill|murder|nazi|hitler|whore|naked)", re.I)
PAST = dict(pair.split("/") for pair in (
    "thought/think gave/give given/give went/go gone/go took/take taken/take came/come saw/see seen/see knew/know "
    "known/know found/find told/tell said/say brought/bring bought/buy left/leave felt/feel kept/keep met/meet "
    "lost/lose stood/stand spoke/speak spoken/speak wrote/write written/write ate/eat drank/drink slept/sleep "
    "ran/run fell/fall sat/sit held/hold heard/hear made/make paid/pay sent/send sold/sell taught/teach won/win "
    "began/begin forgot/forget broke/break broken/break drove/drive flew/fly grew/grow threw/throw wore/wear"
).split())
# A sentence that starts with these has its verb before the subject.
TURNED = set("auf an in mit von zu bei für über um nach aus vor mich dich sich uns euch mir dir ihm ihn ihr".split())
HELPING = {"haben", "sein", "werden"}
JOINS = {"und", "oder", "aber", "sondern", "denn", "als", "wie"}


class Examples:
    def __init__(self, pairs: list[list[str]], lemmas: dict[str, set[str]], words: set[str]):
        """`lemmas` gives the base forms of a lowercase form. `words` are all base forms."""
        self._lemmas, self._words = lemmas, words
        self._particles = {word for word in words if word.islower() and len(word) < 9}
        self._sentences = []
        self._with_lemma: dict[str, list[int]] = defaultdict(list)
        common = Counter(token.lower() for german, _ in pairs for token in WORD.findall(german))
        for german, english in dict((german, english) for german, english in pairs).items():
            tokens = WORD.findall(german)
            if sum(token[0].isalpha() for token in tokens) not in LENGTH or NOT_FOR_LEARNING.search(english):
                continue
            hardest = min(common[token.lower()] for token in tokens)
            turned = 40 if tokens[0].lower() in TURNED or tokens[0].startswith(("Da", "Wo")) else 0
            self._sentences.append((turned - min(hardest, 200) + 8 * abs(len(tokens) - 7), german, english, tokens))
        self._sentences.sort()
        for index, (_, _, _, tokens) in enumerate(self._sentences):
            particles = [at for at in range(1, len(tokens)) if tokens[at] in self._particles and _ends_clause(tokens, at)]
            for lemma in {lemma for at in range(len(tokens)) for lemma in self._base_forms(tokens, at, particles)}:
                self._with_lemma[lemma].append(index)

    def add(self, word: str, kind: str, senses: list[dict], may_be_preposition: bool = False) -> None:
        # The sentences don't tell "zu dir" from "zu teuer".
        if may_be_preposition and kind != "preposition":
            return
        candidates = [self._sentences[index] for index in self._with_lemma.get(word, [])[:LOOK_AT]]
        if word in HELPING:
            candidates = [sentence for sentence in candidates if not self._ends_with_a_verb(sentence[3], word)]
        sometimes_reflexive = any(_is_reflexive(sense) for sense in senses)
        used, told, rules = set(), set(), set()
        for sense in senses:
            fitting = [
                sentence for sentence in candidates
                if sentence[1] not in used and (kind != "preposition" or word in _prepositions(sentence[3]))
                and _fits(sentence[3], sense, kind == "verb" and sometimes_reflexive)
            ]
            meaning = _meaning(sense["meaning"])
            # With a preposition of its own, the sentence shows the difference. Otherwise its English must.
            own = {rule for rule in sense.get("grammar", []) if " + " in rule} - rules
            main = _stems(" ".join(w for w in WORD.findall(meaning) if w.lower() not in NOT_THE_MEANING), kind)
            # Such as "on, at", where the small words are the meaning.
            main = main or _stems(meaning, kind)
            wanted = main - (set() if own else told)
            told |= main
            rules |= own
            if found := next((s for s in fitting if wanted & _stems(s[2], kind)), None):
                used.add(found[1])
                sense["example"] = {"german": found[1], "english": found[2]}

    def _ends_with_a_verb(self, tokens: list[str], word: str) -> bool:
        last = next(token for token in reversed(tokens) if token[0].isalpha())
        return any(lemma.islower() and lemma.endswith("n") and lemma != word for lemma in self._lemmas.get(last, ()))

    def _base_forms(self, tokens: list[str], at: int, particles: list[int]) -> set[str]:
        token = tokens[at]
        # A capital means a noun, except at the start.
        forms = {
            lemma for lemma in self._lemmas.get(token.lower(), ())
            if lemma[0].isupper() == token[0].isupper() or at == 0
        }
        for end in particles:
            whole = {tokens[end] + form for form in forms} & self._words if end > at else None
            # Right before a comma, the verb already ends its own clause.
            if whole and tokens[at + 1][0].isalnum():
                return whole
        return forms


def _ends_clause(tokens: list[str], at: int) -> bool:
    after = tokens[at + 1] if at + 1 < len(tokens) else "."
    return tokens[at].isalpha() and (not after[0].isalnum() or after in JOINS)


def _is_reflexive(sense: dict) -> bool:
    return any(rule.startswith("reflexive") for rule in sense.get("grammar", []))


def _fits(tokens: list[str], sense: dict, check_reflexive: bool) -> bool:
    if check_reflexive and _is_reflexive(sense) != any(token in REFLEXIVE for token in tokens):
        return False
    wanted = [rule.split(" + ")[0] for rule in sense.get("grammar", []) if " + " in rule]
    there = _prepositions(tokens)
    return not wanted or any(word in there or f"da{word}" in there or f"dar{word}" in there for word in wanted)


def _prepositions(tokens: list[str]) -> set[str]:
    """All words that may be one. At the end of a clause it is a part of the verb."""
    return {SHORT_FORMS.get(t.lower(), t.lower()) for at, t in enumerate(tokens) if not _ends_clause(tokens, at)}


def _meaning(text: str) -> str:
    """Without the notes in brackets."""
    return re.sub(r"\([^)]*\)", " ", text) if not text.startswith("(") else text


@cache
def _stems(english: str, kind: str) -> frozenset[str]:
    ending = r"(?<=..)(s|es)$" if kind == "noun" else r"(?<=..)(ing|ed|es|s|e|y|ies|ied)$"
    return frozenset(re.sub(ending, "", PAST.get(word, word)) for word in re.findall(r"[a-z]+", english.lower()))
