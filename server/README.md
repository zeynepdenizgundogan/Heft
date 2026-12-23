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
| `transcribe(feed, episode_id)` | The audio file without inserted ads, and sentences with `start`, `end` and `text` |

Speech recognition is Whisper large-v3-turbo, a free and open model. Nothing is kept: files are deleted after an hour.

Tests: `python3 -m unittest discover server`
