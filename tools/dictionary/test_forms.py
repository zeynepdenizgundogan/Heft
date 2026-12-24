import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[2] / "server"))

from dictionary import Dictionary  # noqa: E402
from forms import table  # noqa: E402


class Forms(unittest.TestCase):
    def test_a_form_has_its_word_and_another_one_when_it_is_a_noun(self):
        dictionary = Dictionary(
            meanings={
                "morgen": [["adverb", "tomorrow"], ["noun", "morning"]],
                "gehen": [["verb", "to go"]],
                "zug": [["noun", "train"]],
            },
            base_forms={"ging": "gehen", "züge": ["zug"], "xyz": "unknown"},
            genders={"m": ["morgen", "zug"]},
        )
        made = table(dictionary, ["morgen", "gehen", "zug", "ging", "züge", "xyz", "not a word"])
        words, forms = made["words"], made["forms"]
        self.assertEqual([words[at] for at in forms["morgen"]], [["morgen", "tomorrow"], ["der Morgen", "morning"]])
        self.assertEqual(words[forms["ging"]], ["gehen", "to go"])
        self.assertEqual(words[forms["züge"]], ["der Zug", "train"])
        self.assertEqual(sorted(forms), ["gehen", "ging", "morgen", "zug", "züge"])


if __name__ == "__main__":
    unittest.main()
