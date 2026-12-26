# Heft's server

Runs on Cloudflare's free plan. It keeps the owner's account, words, sentences, transcripts and books, and has a dictionary. It passes podcast requests on to the private helper in `server/`, and the audio of an episode from the podcast's own site, without keeping it. Its settings are in `wrangler.jsonc`, at the top of the repo.

## Setting it up

1. In Cloudflare: Workers & Pages, Create application, GitHub, this repository.
2. Name `heft`, deploy command `npx wrangler deploy`.
3. In the Worker's Settings, Variables and Secrets, add two secrets: `OWNER_EMAIL` (the only email that can sign up) and `HF_TOKEN` (Hugging Face).

After a forgotten password, add or change the secret `SIGN_UP_AGAIN` to any new text and sign up again.

## Test links

Every branch that is pushed gets its own address, `https://<branch>-heft.<account>.workers.dev`, with `/` in the branch's name as `-`. It has the app of that branch and a server with its own empty account and notebook, so trying it can't change the real one. `tools/build-test-site.sh` puts the app there.

- The secrets for test links are typed in once, in the Worker's Settings, Variables and Secrets, under "Previews Base". Only links made after that have them.
- A test link shares the 5 GB of storage and the podcast helper's free time with the real server.

## Requests

| Request | What it does |
| --- | --- |
| `POST /signup`, `POST /login` with `{email, password, stay}` | Answers `{token}` |
| `POST /logout` | Ends this device's session |
| `GET /podcast/stage` | Whether the helper is awake. If it sleeps, this wakes it up |
| `POST /sync` with `{since, kinds, added, removed, positions}` | Takes a device's changes and answers with everything new since `since`, but only the kinds of things the device names (see `src/notebook.ts`) |
| `POST /words` with `{words}` | Answers the dictionary's entries of at most 40 base forms, without the ones it does not have |
| `/episodes/<id>/transcript` | `POST` keeps and `GET` returns the transcript of an episode, at most 2 MB |
| `POST /books` with `{places}` | Takes the page where the owner stopped in each book, and answers the books and how much room they use |
| `POST /books/<id>` with the title, number of pages, size and date | Announces a book. Its pieces of 1 MB follow with `POST /books/<id>/<number>`, and it is listed when all are there |
| `GET /books/<id>/<number>` | A piece of the book. The words with their base form and short meaning are in the pieces too, see `src/data/books/pack.ts` |
| `POST /books/<id>/delete` | Deletes the book and everything about it |
| `GET /forms` | Every form of the German words, from which the app makes the glossary of a new book |
| `POST /audio` with `{feed, feedId}` | Answers `{path}`, a signed link to the audio of an episode, without inserted ads when the site has such a copy |
| `GET /audio/...` | That link. Works for 12 hours, and takes a `Range` header |
| `/podcast/call/...` | Passed on to the helper |

Everything but the first line and the link needs `Authorization: Bearer <token>`. A refusal is `{problem}`.

## The dictionary

`dictionary/` is made by `tools/dictionary/build.py`, which says where its data comes from. Cloudflare keeps the files next to the server, which reads only the ones it needs. A word's file is found with a small hash that both sides know.

`dictionary/forms/all.json` is made by `tools/dictionary/forms.py`. The app gets it only when the owner adds a book, to find the base form and short meaning of the words in it.
