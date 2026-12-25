# Heft

An offline pocket notebook for learning German: read a text, tap a word, save it. Built with Expo (iOS and Android). The owner uses the web export on GitHub Pages, added to the home screen of an iPhone and an iPad.

The owner does not write code. Talk to them in Turkish, briefly and in plain words. Everything in the app and the repo is in English.

## Rules that never change

1. **The app works without the network.** The one exception is Heft's own server, for five things: logging in and out, finding and preparing a podcast episode, looking up a tapped word, adding, downloading and deleting a book and looking at its original pages, and keeping words, sentences and episodes the same on every device. Without internet a tapped word shows the short meaning from the glossary. Whoever is signed in can open Heft and read, listen and save offline. Listening to an episode that is not downloaded needs Heft's server. Everywhere else `fetch`, `XMLHttpRequest` and `WebSocket` are banned in `src/` by lint. No analytics, no remote fonts.
2. **Personal files never enter the repo.** The repo is public. PDF, EPUB, audio and zip files are in `.gitignore`, and CI fails if one is committed.
3. Every content item has `source`, `license` and `visibility`. `visibility` defaults to `personal`, and only `distributable` content may go into a store build.
4. The app works fine with an empty library.
5. No phase starts before the previous one is finished and approved by the owner. See `docs/PLAN.md`.

## When instructions conflict

The owner's prompt, then this file, then the Expo docs, then the skills in `.claude/skills/`. In particular:

- The colors, fonts and notebook idea are decided. `anti-ui-slop`, `web-design-guidelines` and `ui-ux-pro-max` check the design, they don't replace it. The first two are partly about websites: use what fits a phone app.
- `caveman` is only for when the owner asks for it by name.
- Browser tests use Playwright. The `agent-browser` tool is not installed, so ask the owner before installing it.
- `find-skills` may search, but new skills are added with `tools/vendor-skills.sh` at a pinned commit, never with `npx skills add`, and only after the owner agrees. No paid MCP servers.

## Commands

| Command | What it does |
| --- | --- |
| `npm run typecheck`, `npm run lint`, `npm test` | Fast checks |
| `npm run export:web` | Builds the web preview into `dist/` |
| `npm run test:e2e -- --project chrome` | Tests `dist/` in Chrome (`CHROME_PATH`). WebKit runs in CI. |
| `python3 -m unittest discover server` | Tests the podcast helper |
| `python3 -m unittest discover tools/dictionary` | Tests the tool that makes the dictionary |
| `npm run test:worker` | Checks Heft's own server |
| `npm run verify` | Everything. Run it before saying "done". |

Expo's docs may be blocked in cloud sessions. The same pages are at `https://raw.githubusercontent.com/expo/expo/sdk-58/docs/pages/`.

## Structure

- `docs/FEATURES.md` says where each feature is, what it uses and how to test it. Keep it up to date.
- `src/app/` routes only. `src/features/<name>/` has `components/`, `hooks/`, `model/` and `index.ts`.
- A feature reaches another feature only through its `index.ts`. `data/` and `shared/` never import features. Lint enforces both.
- `src/data/` holds the repository interfaces. Phones use `sqlite/`, the web uses `indexeddb/`, and one test suite (`repositories.test.ts`) covers both. Never use `expo-sqlite` on the web.
- Web-only code stays in `*.web.ts` files and `public/index.html`.
- `src/data/sync/` makes this device and the server the same. A stored word, sentence or episode never changes its content: a corrected one gets a new id.
- Read stored lists with `useStored`, so a change from another device shows up.
- `src/data/books/` keeps the books on a device, apart from everything else. Their lists are read with `useBooks`. Books are only on the site: `books` is null on phones.
- `src/data/heftServer/ask.ts` is the only file that may use `fetch`. Lint enforces it.
- Every screen is below the `AccountGate` in `src/app/_layout.tsx`, which shows the log-in page to anybody who is not logged in.
- `tools/make-installable.mjs` and `tools/service-worker.js` make the exported site open offline from the home screen. The program that reads scanned books, `tesseract/`, is left out of that.
- `server/` is the Python podcast helper, a private Hugging Face Space. It is not part of the app.
- `worker/` is Heft's own server on Cloudflare: the owner's account, their words, sentences, transcripts and books, the dictionary, and the way to the podcast helper and to the audio of an episode. It never keeps audio. Cloudflare publishes it from `main`. Its secrets are only in Cloudflare's dashboard.
- `worker/dictionary/` is made by `tools/dictionary/build.py`, and `forms/` in it by `forms.py`. Never change it by hand, and never add facts that the dictionary does not have.
- `content/` is what ships in the app. All of it must be `distributable`.

## Branches

- Each feature gets its own branch, `feature/<name>`, with its own tests and pull request. The owner tries it on its test link, then merges it.
- Every pushed branch has a test link with its own empty account and notebook (`tools/build-test-site.sh`, `worker/README.md`).
- After one is merged, merge `main` into the other open branches and run their tests again.

## Code

- Screens don't fetch data, hooks do. Business logic is pure functions in `model/`, tested first.
- Files stay under about 200 lines. No unused code, no "might need it later".
- Colors, type and spacing come from `src/shared/theme/`. Interface text comes from `src/shared/strings.ts`. A new feature keeps its text in its own `strings.ts`.
- Touch targets are at least 44 pt. Color never carries meaning alone. Icon buttons need a label.
- Virtualize long lists. Tapping a word must not re-render the whole text (there is a test).
- Every new package must work in Expo Go and gets a one-line reason in `docs/DECISIONS.md`. Ask the owner if that is impossible.
- The app must cost the owner nothing: no paid service, API key or membership. Ask the owner before anything that starts a build, submits to a store, spends money or changes an account.

## Words we use

- **Text**: something to read. **Library**: all texts. **Glossary**: a text's words with their dictionary form and meaning.
- **Podcast**, **episode**: an episode has audio and a **transcript**, which is a list of sentences with their times and a glossary. The transcript is on every device and on Heft's server. The audio plays from the podcast's own address, until the owner **downloads** it. Then the episode is **on this device**.
- **Book**: a PDF of the owner, read as text and pictures in Heft's own reader. It is on Heft's server until they delete it, and its text and pictures are on a device only after they **download** it there. The **original page** is the page of the PDF. A **printed page** is one with exercises, tables or columns, which the reader shows as it was printed. A book is personal and never enters the repo.
- **Podcast helper**: the owner's private Hugging Face Space that prepares episodes.
- **Account**: the owner's email and password on Heft's server. There is only one. **Session**: being logged in on one device. **Stay signed in**: the session outlives closing Heft.
- **Saved word**: a word the user kept, with its article, meaning, details and notes. Words from before the dictionary have the sentence they were tapped in instead of details.
- **Notebook**: everything the user kept, in the sections **Words** and **Sentences**.
- **Sentence**: a part of a text that the user marked and added to the notebook, as long as they like, with where it is from. Not to be confused with a sentence of a transcript.
- **Mark**: a color at one place in one text. A sentence always has one. A word has one only where the user picked a color.
- **Details**: what the dictionary says about a word. At most three meanings, each with what it needs (cases, prepositions, reflexive) and an easy **example** with its English.
- **Grammar**: what the rules in Heft find in a kept sentence. Each finding has a **topic**, such as "Perfect", with an explanation written by hand.
- **Notes**: what the user wrote about a saved word. Always shown apart from the details.
