"""Decides where to cut a long recording, so that no word is cut in half.

Whisper listens to 30 seconds at a time. Fixed, overlapping windows made it lose whole passages.
"""

STEPS_PER_SECOND = 10
SHORTEST = 20 * STEPS_PER_SECOND
LONGEST = 29 * STEPS_PER_SECOND


def find_cuts(loudness: list[float]) -> list[int]:
    """Takes the loudness of every tenth of a second. Returns the steps to cut at."""
    cuts: list[int] = []
    start = 0
    while len(loudness) - start > LONGEST:
        start = min(range(start + SHORTEST, start + LONGEST), key=lambda step: loudness[step])
        cuts.append(start)
    return cuts
