# Heft's server

Runs on Cloudflare's free plan. It keeps the owner's account, words and transcripts, and has a dictionary. It passes podcast requests on to the private helper in `server/`, and the audio of an episode from the podcast's own site, without keeping it. Its settings are in `wrangler.jsonc`, at the top of the repo.

## Setting it up

1. In Cloudflare: Workers & Pages, Create application, GitHub, this repository.
2. Name `heft`, deploy command `npx wrangler deploy`. Cloudflare then also tries every pull request, with an empty account and no secrets.
3. In the Worker's Settings, Variables and Secrets, add two secrets: `OWNER_EMAIL` (the only email that can sign up) and `HF_TOKEN` (Hugging Face).

After a forgotten password, add or change the secret `SIGN_UP_AGAIN` to any new text and sign up again.

## Requests

| Request | What it does |
| --- | --- |
| `POST /signup`, `POST /login` with `{email, password, stay}` | Answers `{token}` |
| `POST /logout` | Ends this device's session |
| `GET /podcast/stage` | Whether the helper is awake |
| `POST /sync` with `{since, added, removed, positions}` | Takes a device's changes and answers with everything new since `since` (see `src/notebook.ts`) |
| `POST /words` with `{words}` | Answers the dictionary's entries of at most 40 base forms, without the ones it does not have |
| `/episodes/<id>/transcript` | `POST` keeps and `GET` returns the transcript of an episode, at most 2 MB |
| `POST /audio` with `{feed, feedId}` | Answers `{path}`, a signed link to the audio of an episode, without inserted ads when the site has such a copy |
| `GET /audio/...` | That link. Works for 12 hours, and takes a `Range` header |
| `/podcast/call/...` | Passed on to the helper |

Everything but the first line and the link needs `Authorization: Bearer <token>`. A refusal is `{problem}`.

## The dictionary

`dictionary/` is made by `tools/dictionary/build.py`, which says where its data comes from. Cloudflare keeps the files next to the server, which reads only the ones it needs. A word's file is found with a small hash that both sides know.
