"""Heft's podcast helper: three calls the app makes while it prepares an episode."""

import tempfile
import time

import gradio as gr
import spaces
import torch
from transformers import pipeline
from transformers.pipelines.audio_utils import ffmpeg_read

import podcasts
from sentences import to_sentences

RATE = 16_000
MAX_AUDIO_MB = 300

recognizer = pipeline(
    "automatic-speech-recognition",
    model="openai/whisper-large-v3-turbo",
    dtype=torch.float16,
    device="cuda",
)


def gpu_seconds(audio) -> int:
    """The GPU time to reserve. The daily free quota must cover the reservation, so keep it tight."""
    minutes = len(audio) / RATE / 60
    return min(120, int(30 + minutes))


@spaces.GPU(duration=gpu_seconds)
def recognize(audio) -> list[dict]:
    result = recognizer(
        {"raw": audio, "sampling_rate": RATE},
        chunk_length_s=30,
        batch_size=16,
        return_timestamps=True,
        generate_kwargs={"language": "german", "task": "transcribe"},
    )
    return result["chunks"]


def find(name: str) -> list[dict]:
    return told(podcasts.find, name)


def episodes(feed: str) -> list[dict]:
    return told(podcasts.list_episodes, feed)


def transcribe(feed: str, episode_id: str) -> tuple[gr.FileData, list[dict]]:
    """Returns the episode's audio and its sentences."""
    data = told(lambda: podcasts.download(podcasts.audio_url(feed, episode_id), MAX_AUDIO_MB))
    audio = ffmpeg_read(data, RATE)
    started = time.monotonic()
    sentences = to_sentences(recognize(audio))
    print(f"{len(audio) / RATE / 60:.0f} min of audio took {time.monotonic() - started:.0f} s")
    with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as file:
        file.write(data)
    return gr.FileData(path=file.name), sentences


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
    gr.api(transcribe)

if __name__ == "__main__":
    app.launch()
