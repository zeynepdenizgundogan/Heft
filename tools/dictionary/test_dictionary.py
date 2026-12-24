import unittest

from examples import Examples
from senses import grammar, senses


def verb(meaning, tags=(), note=None, **more):
    return {"glosses": [meaning], "tags": list(tags), "info_templates": [{"expansion": note}] if note else [], **more}


class Grammar(unittest.TestCase):
    def of(self, tags, note=None):
        return grammar("verb", verb("", tags, note))

    def test_a_transitive_verb_takes_the_accusative(self):
        self.assertEqual(self.of(["transitive"]), ["accusative"])

    def test_reads_cases_and_prepositions(self):
        self.assertEqual(self.of([], "[with dative ‘someone’ and bei (+ dative) ‘with’]"), ["dative", "bei + dative"])
        self.assertEqual(self.of(["intransitive"], "[with auf (+ accusative)]"), ["auf + accusative"])
        self.assertEqual(
            self.of(["ditransitive"], "[with dative ‘someone’ and accusative ‘something, with genitive’]"),
            ["dative", "accusative"],
        )

    def test_says_when_a_verb_is_reflexive(self):
        self.assertEqual(self.of(["reflexive"], "[with über (+ accusative)]"), ["reflexive", "über + accusative"])
        self.assertEqual(self.of(["transitive", "dative", "reflexive"]), ["reflexive (dative)", "accusative"])

    def test_leaves_out_what_is_rare_regional_or_not_a_case(self):
        note = "[with accusative or (Switzerland) dative or bei (+ dative) or (rare) genitive or zu (+ infinitive)]"
        self.assertEqual(self.of([], note), ["accusative", "bei + dative"])

    def test_says_nothing_when_the_dictionary_says_nothing(self):
        self.assertEqual(self.of(["weak"]), [])
        self.assertEqual(grammar("noun", {"glosses": ["fear"], "tags": ["transitive"]}), [])


class Senses(unittest.TestCase):
    def test_keeps_the_notes_in_brackets(self):
        self.assertEqual(senses("verb", [verb("to maintain (chiefly a machine)")])[0]["meaning"], "to maintain (chiefly a machine)")

    def test_does_not_repeat_the_cases_in_the_meaning(self):
        told = verb("to be all right [with dative ‘for someone’]", [], "[with dative ‘for someone’]")
        self.assertEqual(senses("verb", [told]), [{"meaning": "to be all right", "grammar": ["dative"]}])

    def test_puts_the_helping_verb_after_the_real_meaning(self):
        found = senses("verb", [verb("forms the perfect", ["auxiliary"]), verb("to be", [])])
        self.assertEqual([sense["meaning"] for sense in found], ["to be", "forms the perfect"])

    def test_takes_the_meaning_above_when_the_last_one_is_only_about_cases(self):
        look, like = verb("to look", []), verb("", [], "[with nach (+ dative) ‘like something’]")
        like["glosses"] = ["to look", "[with nach (+ dative) ‘like something’]"]
        self.assertEqual(senses("verb", [look, like]), [{"meaning": "to look", "grammar": ["nach + dative"]}])

    def test_puts_old_and_rare_meanings_last_and_leaves_out_other_forms(self):
        found = senses("verb", [
            verb("to say", ["archaic"]),
            verb("inflection of gehen", ["form-of"]),
            verb("to go", []),
            verb("to go", []),
        ])
        self.assertEqual([sense["meaning"] for sense in found], ["to go", "to say"])

    def test_a_usual_meaning_that_is_rarely_transitive_stays_first(self):
        tags = ["intransitive", "transitive", "rare"]
        think = verb("to think", tags, "[with an (+ accusative)]", raw_glosses=["(intransitive or rarely transitive) to think"])
        found = senses("verb", [think, verb("to imagine", ["transitive"])])
        self.assertEqual(found[0], {"meaning": "to think", "grammar": ["an + accusative"]})


class ExampleSentences(unittest.TestCase):
    LEMMAS = {
        "rufe": {"rufen"}, "rufst": {"rufen"}, "freue": {"freuen"}, "freut": {"freuen"}, "warte": {"warten"},
        "wartet": {"warten"}, "denke": {"denken"}, "bank": {"Bank"},
    }
    WORDS = {"rufen", "an", "anrufen", "freuen", "warten", "denken", "Bank"}

    def find(self, pairs, word, *found):
        kind = "noun" if word[0].isupper() else "verb"
        entry = [{"meaning": meaning, "grammar": list(rules)} for meaning, *rules in found]
        Examples(pairs, self.LEMMAS, self.WORDS).add(word, kind, entry)
        return [sense.get("example", {}).get("german") for sense in entry]

    def test_takes_the_easy_sentence_whose_translation_has_the_meaning(self):
        pairs = [
            ["Er sitzt auf der Bank.", "He is sitting on the bench."],
            ["Die Bank ist heute zu.", "The bank is closed today."],
            ["Die Bank gewährt der Regierung unverzüglich einen Überbrückungskredit.", "The bank immediately grants the government a loan."],
        ]
        self.assertEqual(
            self.find(pairs, "Bank", ["bench"], ["bank (financial institution)"]),
            ["Er sitzt auf der Bank.", "Die Bank ist heute zu."],
        )

    def test_shows_the_preposition_of_each_meaning(self):
        pairs = [
            ["Ich freue mich auf den Sommer.", "I am looking forward to the summer."],
            ["Ich freue mich über den Brief.", "I am happy about the letter."],
            ["Das freut mich sehr.", "That makes me very glad."],
        ]
        self.assertEqual(
            self.find(
                pairs, "freuen",
                ["to look forward to", "reflexive", "auf + accusative"],
                ["to be glad, happy", "reflexive", "über + accusative"],
            ),
            ["Ich freue mich auf den Sommer.", "Ich freue mich über den Brief."],
        )

    def test_does_not_take_a_separable_verb_for_its_base_verb(self):
        pairs = [["Ich rufe dich an.", "I will call you."], ["Ich rufe laut deinen Namen.", "I call your name loudly."]]
        self.assertEqual(self.find(pairs, "rufen", ["to call"]), ["Ich rufe laut deinen Namen."])
        self.assertEqual(self.find(pairs, "anrufen", ["to call"]), ["Ich rufe dich an."])

    def test_prefers_a_sentence_that_starts_simply(self):
        pairs = [["Auf mich wartet heute niemand.", "Nobody is waiting for me today."], ["Er wartet heute auf mich.", "He is waiting for me today."]]
        self.assertEqual(self.find(pairs, "warten", ["to wait", "auf + accusative"]), ["Er wartet heute auf mich."])

    def test_does_not_show_two_similar_meanings_with_the_same_word(self):
        pairs = [["Bitte rufe laut.", "Please call loudly."], ["Ich rufe ein Taxi.", "I will call a taxi."]]
        self.assertEqual(self.find(pairs, "rufen", ["to call out"], ["to call upon"])[1], None)

    def test_a_noun_is_not_explained_with_an_english_verb(self):
        self.assertEqual(self.find([["Die Bank fuhr ab.", "The bank pulled out."]], "Bank", ["pull"]), [None])

    def test_does_not_take_a_part_of_a_verb_for_a_preposition(self):
        pairs = [["Ich rufe dich an.", "I will call on you."], ["Ich denke an dich.", "I rely on you."]]
        examples = Examples(pairs, {**self.LEMMAS, "an": {"an"}}, self.WORDS)
        entry = [{"meaning": "on"}]
        examples.add("an", "preposition", entry)
        self.assertEqual(entry[0]["example"]["german"], "Ich denke an dich.")

    def test_does_not_show_a_verb_that_only_helps_another(self):
        pairs = [["Ich habe das nie gemacht.", "I have never done it on my own."], ["Ich habe zwei Hunde.", "I own two dogs."]]
        lemmas = {"habe": {"haben"}, "gemacht": {"machen"}, "hunde": {"Hund"}}
        entry = [{"meaning": "to have, to own"}]
        Examples(pairs, lemmas, {"haben", "machen", "Hund"}).add("haben", "verb", entry)
        self.assertEqual(entry[0]["example"]["german"], "Ich habe zwei Hunde.")

    def test_shows_no_sentence_when_the_word_may_be_a_preposition_in_it(self):
        entry = [{"meaning": "too"}]
        Examples([["Er kommt auch zu mir.", "He is coming to me, too."]], {"zu": {"zu"}}, {"zu"}).add("zu", "adverb", entry, True)
        self.assertEqual(entry, [{"meaning": "too"}])

    def test_shows_nothing_rather_than_another_meaning(self):
        pairs = [["Er wartet auf den Bus.", "He is waiting for the bus."]]
        self.assertEqual(self.find(pairs, "warten", ["to wait"], ["to maintain"]), ["Er wartet auf den Bus.", None])


if __name__ == "__main__":
    unittest.main()
