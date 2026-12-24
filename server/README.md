---
title: Heft Podcast Helper
emoji: 🎧
colorFrom: blue
colorTo: gray
sdk: gradio
sdk_version: 6.34.0
python_version: "3.12"
app_file: app.py
---

Heft can't run Python on a phone, so this small server prepares podcast episodes for it.
It runs as a private Space on Hugging Face, on the free ZeroGPU hardware.

| Call | Gives back |
| --- | --- |
| `find(name)` | Podcasts with that name |
| `episodes(feed)` | A podcast's episodes that have audio |
| `audio(feed, episode_id)` | Gets the audio and cuts the inserted ads, ready for `transcribe`. Heft does not download the file. |
| `transcribe(feed, episode_id)` | `sentences` with `start`, `end` and `text`, and a `glossary` with the base form and meaning of their words. Call `audio` first. |

Speech recognition is Whisper large-v3-turbo, a free and open model. Meanings come from Wiktionary (CC BY-SA 4.0).
Only the latest episode is kept, until the next one or until the Space goes to sleep.

Tests: `python3 -m unittest discover server`
