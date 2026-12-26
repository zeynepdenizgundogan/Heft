import unittest
from unittest.mock import patch

import podcasts
from ads import download_without_ad, remove_inserted_ad
from cuts import find_cuts
from dictionary import Dictionary
from sentences import to_sentences

FEED = """<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd"><channel>
<title>Test Podcast</title>
<item><title>2: Über Grüße</title><guid>ep-2</guid>
  <pubDate>Tue, 01 Dec 2026 05:00:00 +0000</pubDate><itunes:duration>00:31:05</itunes:duration>
  <enclosure url="https://cdn.example/2.mp3" type="audio/mpeg" length="1"/></item>
<item><title>News without audio</title><guid>ep-x</guid></item>
<item><title>1: Hallo</title>
  <pubDate>Tue, 24 Nov 2026 05:00:00 +0000</pubDate><itunes:duration>1865</itunes:duration>
  <enclosure url="https://cdn.example/1.mp3" type="audio/mpeg" length="1"/></item>
</channel></rss>""".encode()


class Episodes(unittest.TestCase):
    def setUp(self):
        patcher = patch.object(podcasts, "download", return_value=FEED)
        self.download = patcher.start()
        self.addCleanup(patcher.stop)

    def test_lists_episodes_that_have_audio(self):
        self.assertEqual(
            podcasts.list_episodes("https://feed.example"),
            [
                {"id": "ep-2", "title": "2: Über Grüße", "date": "2026-12-01", "seconds": 1865},
                {"id": "https://cdn.example/1.mp3", "title": "1: Hallo", "date": "2026-11-24", "seconds": 1865},
            ],
        )

    def test_finds_the_audio_of_one_episode(self):
        self.assertEqual(podcasts.audio("https://feed.example", "ep-2"), ("https://cdn.example/2.mp3", 1865))

    def test_says_so_when_the_episode_is_gone(self):
        with self.assertRaisesRegex(podcasts.PodcastError, "no longer"):
            podcasts.audio("https://feed.example", "old")

    def test_says_so_when_the_feed_is_not_a_feed(self):
        self.download.return_value = b"<html><br></html>"
        with self.assertRaisesRegex(podcasts.PodcastError, "could not be read"):
            podcasts.list_episodes("https://feed.example")

    def test_searches_by_name(self):
        self.download.return_value = (
            '{"results":[{"collectionName":"Easy German","artistName":"Cari","feedUrl":"https://f.example"},'
            '{"collectionName":"No feed","artistName":"X"}]}'
        ).encode()
        self.assertEqual(
            podcasts.find("Easy German & Co"),
            [{"title": "Easy German", "author": "Cari", "feed": "https://f.example"}],
        )
        self.assertIn("term=Easy+German+%26+Co", self.download.call_args.args[0])


class Download(unittest.TestCase):
    def test_refuses_anything_but_web_addresses(self):
        with self.assertRaisesRegex(podcasts.PodcastError, "web address"):
            podcasts.download("file:///etc/passwd", 10)


class Sentences(unittest.TestCase):
    def texts(self, text):
        return [s["text"] for s in to_sentences([{"text": text, "start": 0.0, "end": 9.0}])]

    def test_joins_phrases_until_the_sentence_ends(self):
        phrases = [
            {"text": " Heute sprechen wir", "start": 0.0, "end": 1.5},
            {"text": " über Berlin.", "start": 1.5, "end": 2.8},
            {"text": " Schön, oder?", "start": 3.0, "end": 4.0},
        ]
        self.assertEqual(
            to_sentences(phrases),
            [
                {"start": 0.0, "end": 2.8, "text": "Heute sprechen wir über Berlin."},
                {"start": 3.0, "end": 4.0, "text": "Schön, oder?"},
            ],
        )

    def test_guesses_the_time_when_a_sentence_starts_inside_a_phrase(self):
        self.assertEqual(
            to_sentences([{"text": " Aha. Gut.", "start": 10.0, "end": 19.0}]),
            [
                {"start": 10.0, "end": 14.0, "text": "Aha."},
                {"start": 15.0, "end": 19.0, "text": "Gut."},
            ],
        )

    def test_does_not_split_after_dates_and_abbreviations(self):
        text = "Am 24. Dezember kommt z. B. Dr. Weiß mit usw. im Gepäck."
        self.assertEqual(self.texts(text), [text])

    def test_splits_after_a_year(self):
        self.assertEqual(self.texts("Das war 2027. Manuel lacht."), ["Das war 2027.", "Manuel lacht."])

    def test_splits_after_a_closing_quote(self):
        self.assertEqual(self.texts("Er sagt: „Ja.“ Dann geht er."), ["Er sagt: „Ja.“", "Dann geht er."])

    def test_keeps_an_unfinished_last_sentence(self):
        self.assertEqual(self.texts(" Tschüss"), ["Tschüss"])

    def test_skips_silence(self):
        self.assertEqual(self.texts(" "), [])


def frame(number, starts_fresh=False):
    """One MP3 frame of 417 bytes (1152 samples at 44.1 kHz, 128 kbit/s)."""
    leans_on_earlier_bytes = b"\x00\x00" if starts_fresh else b"\x40\x00"
    return b"\xff\xfb\x90\x64" + leans_on_earlier_bytes + number.to_bytes(4, "big") * 102 + b"\x00" * 3


class Ads(unittest.TestCase):
    FRAME = 1152 / 44100
    before = [frame(n) for n in range(400)]
    after = [frame(n) for n in range(400, 1000)]
    ad = [frame(5000, starts_fresh=True)] + [frame(n) for n in range(5001, 5300)]
    seconds = round(1000 * FRAME)

    def cut(self, frames, seconds=None):
        return remove_inserted_ad(b"".join(frames), seconds or self.seconds)

    def test_gives_back_the_podcast_as_it_was(self):
        # The site repeats the last frame before the ad when the podcast goes on.
        with_ad = self.before + self.ad + [self.before[-1]] + self.after
        self.assertEqual(self.cut(with_ad), b"".join(self.before + self.after))

    def test_keeps_the_tags_at_the_start_of_the_file(self):
        tags = b"ID3\x04\x00\x00\x00\x00\x00\x05hello"
        with_ad = [tags] + self.before + self.ad + [self.before[-1]] + self.after
        self.assertEqual(self.cut(with_ad), b"".join([tags] + self.before + self.after))

    def test_corrects_the_length_written_in_the_first_frame(self):
        def info(frames):
            start = b"\xff\xfb\x90\x64".ljust(36, b"\x00") + b"Info\x00\x00\x00\x03"
            return (start + frames.to_bytes(4, "big") + ((frames + 1) * 417).to_bytes(4, "big")).ljust(417, b"\x00")

        with_ad = [info(1301)] + self.before + self.ad + [self.before[-1]] + self.after
        self.assertEqual(self.cut(with_ad), b"".join([info(1000)] + self.before + self.after))

    def test_leaves_a_file_of_the_right_length_alone(self):
        repeated = self.before + self.ad + [self.before[-1]] + self.after
        self.assertEqual(self.cut(repeated, round(1301 * self.FRAME)), b"".join(repeated))

    def test_leaves_the_file_alone_when_the_ad_has_no_clear_end(self):
        unclear = self.before + self.ad + self.after
        self.assertEqual(self.cut(unclear), b"".join(unclear))

    def test_does_not_take_silence_for_the_end_of_an_ad(self):
        # Silent frames are all the same, so two pauses can look like the two ends of an ad.
        silence = [frame(9)] * 5
        speech = self.before + silence + self.ad + silence + self.after
        self.assertEqual(self.cut(speech, round(1010 * self.FRAME)), b"".join(speech))

    def test_leaves_the_file_alone_without_a_known_length_or_mp3_frames(self):
        with_ad = b"".join(self.before + self.ad + [self.before[-1]] + self.after)
        self.assertEqual(remove_inserted_ad(with_ad, None), with_ad)
        self.assertEqual(remove_inserted_ad(b"not an mp3" * 50, 30), b"not an mp3" * 50)

    def get(self, copies):
        """What we end up with, and how often the site was asked. A listener gets the same copy again."""
        left = [b"".join(frames) for frames in copies]
        listeners, asked = {}, []

        def download(listener):
            asked.append(listener)
            if listener not in listeners:
                listeners[listener] = left.pop(0)
            return listeners[listener]

        mp3 = download_without_ad(download, self.seconds)
        # Comparing two whole files that differ would take minutes.
        return hash(mp3), len(asked)

    def test_downloads_again_while_an_ad_can_not_be_cut(self):
        clean, unclear = self.before + self.after, self.before + self.ad + self.after
        self.assertEqual(self.get([unclear, unclear, clean, clean]), (hash(b"".join(clean)), 3))

    def test_downloads_once_when_the_ad_can_be_cut(self):
        with_ad = self.before + self.ad + [self.before[-1]] + self.after
        self.assertEqual(self.get([with_ad, with_ad]), (hash(b"".join(self.before + self.after)), 1))

    def test_takes_what_it_has_after_some_downloads(self):
        unclear = self.before + self.ad + self.after
        self.assertEqual(self.get([unclear] * 20), (hash(b"".join(unclear)), 5))


class Glossary(unittest.TestCase):
    dictionary = Dictionary(
        meanings={
            "bahnhof": [["noun", "railway station; train station (building)"], ["noun", "[formal (old)] train station"], ["noun", "stop"]],
            "see": [["noun", "lake"], ["noun", "sea"]],
            "gehen": [["verb", "to go, to walk"], ["noun", "walking"]],
            "abgehen": [["verb", "to leave"]],
            "morgen": [["adverb", "tomorrow"], ["noun", "morning", "capital"]],
            "engagiert": [["adjective", "committed"]],
            "engagieren": [["verb", "to engage"]],
            "leute": [["noun", "people"]],
            "sein": [["auxiliary", "forms the perfect"], ["verb", "to be"]],
        },
        base_forms={"bahnhöfe": "bahnhof", "ging": ["gehen", "abgehen"], "engagiert": "engagieren"},
        genders={"m": ["bahnhof", "morgen"], "mf": ["see"], "n": ["gehen"]},
    )

    def look_up(self, text):
        return self.dictionary.glossary([{"start": 0, "end": 1, "text": text}])

    def test_gives_nouns_their_article_and_base_form(self):
        self.assertEqual(
            self.look_up("Zwei Bahnhöfe.")["Bahnhöfe"],
            {"word": "der Bahnhof", "meaning": "railway station; train station; stop"},
        )

    def test_gives_verbs_their_base_form(self):
        self.assertEqual(self.look_up("Er ging.")["ging"], {"word": "gehen", "meaning": "to go, to walk"})

    def test_prefers_the_real_meaning_of_a_helping_verb(self):
        self.assertEqual(self.look_up("Das muss sein.")["sein"]["meaning"], "to be")

    def test_prefers_a_word_that_has_its_own_entry(self):
        self.assertEqual(self.look_up("Er ist engagiert.")["engagiert"]["meaning"], "committed")

    def test_tells_nouns_from_other_words_by_their_capital(self):
        found = self.look_up("Bis morgen oder am Morgen.")
        self.assertEqual(found["morgen"], {"word": "morgen", "meaning": "tomorrow"})
        self.assertEqual(found["Morgen"], {"word": "der Morgen", "meaning": "morning"})

    def test_does_not_take_the_first_word_of_a_sentence_for_a_noun(self):
        self.assertEqual(self.look_up("Morgen kommt er.")["Morgen"]["meaning"], "tomorrow")
        self.assertEqual(self.look_up("Leute kommen.")["Leute"], {"word": "Leute", "meaning": "people"})

    def test_leaves_the_article_out_when_a_noun_has_two(self):
        self.assertEqual(self.look_up("Der See.")["See"]["word"], "See")

    def test_leaves_unknown_words_out(self):
        self.assertEqual(self.look_up("Hallo, Manuel!"), {})


class Cuts(unittest.TestCase):
    def test_short_audio_stays_whole(self):
        self.assertEqual(find_cuts([1.0] * 250), [])

    def test_cuts_at_the_quietest_moment_before_the_limit(self):
        loudness = [1.0] * 500
        loudness[230] = 0.0
        loudness[100] = 0.0
        self.assertEqual(find_cuts(loudness), [230])

    def test_no_part_is_longer_than_the_limit(self):
        cuts = [0, *find_cuts([1.0] * 5000), 5000]
        self.assertLessEqual(max(b - a for a, b in zip(cuts, cuts[1:])), 290)


if __name__ == "__main__":
    unittest.main()
