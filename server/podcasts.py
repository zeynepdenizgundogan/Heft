"""Finds podcasts by name and reads their public feeds."""

import json
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime

SEARCH = "https://itunes.apple.com/search"
MB = 1024 * 1024
DURATION = "{http://www.itunes.com/dtds/podcast-1.0.dtd}duration"


class PodcastError(Exception):
    """Something the listener can be told about."""


def download(url: str, max_mb: int, client: str = "podcast-client") -> bytes:
    if urllib.parse.urlsplit(url).scheme not in ("http", "https"):
        raise PodcastError("That is not a web address.")
    request = urllib.request.Request(url, headers={"User-Agent": client})
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            data = response.read(max_mb * MB + 1)
    except (urllib.error.URLError, TimeoutError) as error:
        raise PodcastError("The podcast's site did not answer.") from error
    if len(data) > max_mb * MB:
        raise PodcastError("The file is too large.")
    return data


def find(name: str) -> list[dict]:
    query = urllib.parse.urlencode({"media": "podcast", "limit": 10, "term": name})
    results = json.loads(download(f"{SEARCH}?{query}", 5))["results"]
    return [
        {"title": r["collectionName"], "author": r.get("artistName", ""), "feed": r["feedUrl"]}
        for r in results
        if r.get("feedUrl")
    ]


def list_episodes(feed: str) -> list[dict]:
    return [
        {
            "id": _id(item),
            "title": item.findtext("title", "").strip(),
            "date": _date(item.findtext("pubDate")),
            "seconds": _seconds(item.findtext(DURATION)),
        }
        for item in _items(feed)
    ]


def audio(feed: str, episode_id: str) -> tuple[str, int | None]:
    """Returns the address of an episode's audio and its length in seconds."""
    for item in _items(feed):
        if _id(item) == episode_id:
            return item.find("enclosure").get("url"), _seconds(item.findtext(DURATION))
    raise PodcastError("This episode is no longer in the podcast's feed.")


def _items(feed: str) -> list[ET.Element]:
    try:
        root = ET.fromstring(download(feed, 50))
    except ET.ParseError as error:
        raise PodcastError("The podcast's feed could not be read.") from error
    return [i for i in root.iter("item") if i.find("enclosure") is not None and i.find("enclosure").get("url")]


def _id(item: ET.Element) -> str:
    return item.findtext("guid") or item.find("enclosure").get("url")


def _date(text: str | None) -> str | None:
    try:
        return parsedate_to_datetime(text).date().isoformat() if text else None
    except ValueError:
        return None


def _seconds(text: str | None) -> int | None:
    """Feeds write 1865, 31:05 or 00:31:05."""
    try:
        total = 0
        for part in (text or "").split(":"):
            total = total * 60 + int(part)
        return total
    except ValueError:
        return None
