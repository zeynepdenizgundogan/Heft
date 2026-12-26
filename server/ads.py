"""Takes out the ad a podcast's site puts into the file while we download it.

Sponsor messages the hosts recorded are part of the podcast, so they stay.
"""

import struct
from typing import Callable

BITRATES = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
SAMPLE_RATES = [44100, 48000, 32000]
# Feeds round an episode's length to whole seconds.
TOLERANCE = 1.5
TRIES = 5


def download_without_ad(download: Callable[[str], bytes], seconds: int | None) -> bytes:
    """Some copies have no ad, so it is worth asking again.

    The site gives a listener the same copy each time, so `download` gets another name for each try.
    """
    for number in range(1, TRIES + 1):
        mp3 = remove_inserted_ad(download(f"podcast-client/{number}"), seconds)
        if _extra(_frames(mp3), seconds) <= TOLERANCE:
            break
    return mp3


def remove_inserted_ad(mp3: bytes, seconds: int | None) -> bytes:
    """Returns the file as the podcast made it, or unchanged when the ad's place is not certain.

    `seconds` is the length in the podcast's feed, which doesn't count the ad. The ad starts with a
    frame that needs no earlier bytes. After the ad, the site repeats the last frame before it.
    """
    frames = list(_frames(mp3))
    extra = _extra(frames, seconds)
    if extra <= TOLERANCE:
        return mp3

    places: dict[bytes, list[int]] = {}
    for index, (start, end, _) in enumerate(frames):
        places.setdefault(mp3[start:end], []).append(index)

    ads = []
    for first in range(1, len(frames)):
        before = frames[first - 1]
        same = places[mp3[before[0] : before[1]]]
        # Silent frames are all alike. Only a frame that is there exactly twice marks an ad.
        if _starts_fresh(mp3, frames[first][0]) and len(same) == 2 and same[1] >= first:
            length = sum(frame[2] for frame in frames[first : same[1] + 1])
            if abs(length - extra) <= TOLERANCE:
                ads.append((first, same[1]))
    if len(ads) != 1:
        return mp3
    first, last = ads[0]
    start, end = frames[first][0], frames[last][1]
    head = _shorten(mp3[:start], frames[0][0], last + 1 - first, end - start)
    return head + mp3[end:]


def _extra(frames, seconds: int | None) -> float:
    """How much longer the sound is than the feed says."""
    return sum(length for _, _, length in frames) - seconds if seconds else 0


def _shorten(mp3: bytes, first_frame: int, frames: int, size: int) -> bytes:
    """Many files say in their first frame how long they are. Players show that length."""
    at = max(mp3.find(name, first_frame, first_frame + 50) for name in (b"Info", b"Xing"))
    if at < 0 or mp3[at + 7] & 3 != 3:
        return mp3
    old_frames, old_size = struct.unpack(">II", mp3[at + 8 : at + 16])
    return mp3[: at + 8] + struct.pack(">II", old_frames - frames, old_size - size) + mp3[at + 16 :]


def _frames(mp3: bytes):
    """Yields the start, end and seconds of each MPEG-1 Layer III frame."""
    at = 0
    if mp3[:3] == b"ID3":
        at = 10 + (mp3[6] << 21 | mp3[7] << 14 | mp3[8] << 7 | mp3[9])
    while at + 6 <= len(mp3):
        bitrate, rate = mp3[at + 2] >> 4, mp3[at + 2] >> 2 & 3
        if mp3[at] == 0xFF and mp3[at + 1] & 0xFE == 0xFA and 0 < bitrate < 15 and rate < 3:
            size = 144_000 * BITRATES[bitrate] // SAMPLE_RATES[rate] + (mp3[at + 2] >> 1 & 1)
            yield at, at + size, 1152 / SAMPLE_RATES[rate]
            at += size
        else:
            at += 1


def _starts_fresh(mp3: bytes, frame: int) -> bool:
    """A frame's first 9 bits after the header (and its checksum) say how far back its sound data starts."""
    at = frame + (4 if mp3[frame + 1] & 1 else 6)
    return mp3[at] == 0 and mp3[at + 1] & 0x80 == 0
