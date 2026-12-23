import unittest
from unittest.mock import patch

import podcasts
from cuts import find_cuts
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
        self.assertEqual(podcasts.audio_url("https://feed.example", "ep-2"), "https://cdn.example/2.mp3")

    def test_says_so_when_the_episode_is_gone(self):
        with self.assertRaisesRegex(podcasts.PodcastError, "no longer"):
            podcasts.audio_url("https://feed.example", "old")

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
