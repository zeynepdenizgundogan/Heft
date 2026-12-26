"""Heft's podcast helper: the calls the app makes while it prepares an episode."""

import os
import tempfile
import time

import gradio as gr
import numpy as np
import spaces
import torch
from transformers import pipeline
from transformers.pipelines.audio_utils import ffmpeg_read

import podcasts
from ads import download_without_ad
from cuts import STEPS_PER_SECOND, find_cuts
from dictionary import load as load_dictionary
from sentences import to_sentences

RATE = 16_000
MAX_AUDIO_MB = 300

# Kept until the next episode, so asking again after a lost connection costs no GPU time.
latest: dict = {}
dictionary = load_dictionary()

recognizer = pipeline(
    "automatic-speech-recognition",
    model="openai/whisper-large-v3-turbo",
    dtype=torch.float16,
    device="cuda",
)


def split(audio: np.ndarray) -> list[np.ndarray]:
    step = RATE // STEPS_PER_SECOND
    steps = audio[: len(audio) // step * step].reshape(-1, step)
    loudness = np.sqrt((steps**2).mean(axis=1)).tolist()
    return np.split(audio, [cut * step for cut in find_cuts(loudness)])


def gpu_seconds(parts: list[np.ndarray]) -> int:
    """The GPU time to reserve. The daily free quota must cover the reservation, so keep it tight."""
    return min(120, 20 + len(parts) // 4)


@spaces.GPU(duration=gpu_seconds)
def recognize(parts: list[np.ndarray]) -> list[list[dict]]:
    """The timed phrases of each part. Times start again at 0 in every part.

    Whisper can time single words too, but that took more than the free GPU time allows.
    """
    results = recognizer(
        [{"raw": part, "sampling_rate": RATE} for part in parts],
        batch_size=16,
        return_timestamps=True,
        generate_kwargs={"language": "german", "task": "transcribe"},
    )
    return [result["chunks"] for result in results]


def to_phrases(audio: np.ndarray) -> list[dict]:
    parts = split(audio)
    phrases = []
    offset = 0.0
    for part, chunk in zip(parts, recognize(parts)):
        length = len(part) / RATE
        for phrase in chunk:
            start, end = phrase["timestamp"]
            end = length if end is None else end
            phrases.append({"text": phrase["text"], "start": offset + start, "end": offset + end})
        offset += length
    return phrases


def find(name: str) -> list[dict]:
    return told(podcasts.find, name)


def episodes(feed: str) -> list[dict]:
    return told(podcasts.list_episodes, feed)


def audio(feed: str, episode_id: str) -> gr.FileData:
    """The first step of preparing an episode: its audio, without an ad its site put in."""
    if latest.get("episode") != (feed, episode_id):
        url, seconds = told(podcasts.audio, feed, episode_id)
        data = download_without_ad(
            lambda client: told(podcasts.download, url, MAX_AUDIO_MB, client), seconds
        )
        with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as file:
            file.write(data)
        if latest:
            os.remove(latest["path"])
        latest.clear()
        latest.update(episode=(feed, episode_id), path=file.name)
    return gr.FileData(path=latest["path"])


def transcribe(feed: str, episode_id: str) -> dict:
    """The second step: the sentences of the audio we just sent, and the meanings of their words."""
    if latest.get("episode") != (feed, episode_id):
        raise gr.Error("The podcast helper restarted meanwhile. Try again.")
    if "transcript" not in latest:
        started = time.monotonic()
        with open(latest["path"], "rb") as file:
            sentences = to_sentences(to_phrases(ffmpeg_read(file.read(), RATE)))
        print(f"An episode took {time.monotonic() - started:.0f} s")
        latest["transcript"] = {"sentences": sentences, "glossary": dictionary.glossary(sentences)}
    return latest["transcript"]


def told(call, *args):
    """Shows the listener the reason instead of a general error."""
    try:
        return call(*args)
    except podcasts.PodcastError as error:
        raise gr.Error(str(error)) from error


with gr.Blocks(delete_cache=(3600, 3600)) as app:
    gr.Markdown("Heft's podcast helper. The app talks to it, there is nothing to do here.")
    gr.api(find)
    gr.api(episodes)
    gr.api(audio, concurrency_id="episode")
    gr.api(transcribe, concurrency_id="episode")

if __name__ == "__main__":
    app.launch()
