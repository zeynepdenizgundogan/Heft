# Where everything is

When something is wrong, find the feature here, open its folder, and run its tests. Each feature is a folder in `src/features/`. A feature can only use what another one offers in its `index.ts`, and lint stops everything else, so a change inside one folder can't break the inside of another.

| Feature | What it does | Folder | Uses |
| --- | --- | --- | --- |
| Account | Log in, log out, stay signed in | `src/features/account/` | |
| Today | The first page: go on reading or listening, recent words | `src/features/today/` | Podcasts, Words, Account, Sync |
| Library | The list of texts, books and episodes | `src/features/library/` | Books, Podcasts, Sync |
| Reader | A text, and the sheet that opens when a word is tapped | `src/features/reader/` | Words, Sentences |
| Podcasts | Find, prepare, play and download episodes | `src/features/podcasts/` | Reader, Sentences, Account |
| Books | The owner's own PDFs: add, download, read, delete | `src/features/books/`, `src/data/books/` | Reader, Sentences, Account |
| Notebook | The tab with everything the user kept, in the sections Words and Sentences | `src/features/notebook/` | Words, Sentences, Grammar |
| Words | The saved words, looking a word up, notes | `src/features/words/` | Account |
| Sentences | Marking a part of a text, its color and note, the saved sentences | `src/features/sentences/` | |
| Grammar | Finds the grammar of a kept sentence and explains it in English | `src/features/grammar/` | Reader |
| Sync | Keeps this device and the server the same | `src/features/sync/`, `src/data/sync/` | Account |

How a book is read when it is added: `src/features/books/pdf/readBook.web.ts` goes through the pages, and the rules are in `model/`. `lines.ts` or `scannedLines.ts` make lines, `withoutMargins.ts` leaves out page numbers, `makeParts.ts` makes titles and paragraphs, and `pictureBoxes.ts` finds the pictures. `printedPage.ts` decides which pages stay as they were printed, and `components/PrintedPage.web.tsx` shows them. `e2e/textbook.spec.ts` tests them.

How grammar is found: `src/features/grammar/model/findGrammar.ts` cuts the sentence into clauses and asks `order.ts` (where the verb stands), `verbs.ts` (tenses and verbs in two parts) and `cases.ts` (prepositions, genitive, reflexive). The explanations are in `strings.ts`.

Inside a feature: `components/` is what is on the screen, `hooks/` gets and saves data, `model/` has the rules. A test is next to the file it tests and ends in `.test.ts` or `.test.tsx`.

| To test | Run |
| --- | --- |
| One feature | `npx jest src/features/words` |
| The whole app in a browser | `npm run export:web`, then `npm run test:e2e -- --project chrome` |
| Heft's server (`worker/`) | `npm run test:worker` |
| The podcast helper (`server/`) | `python3 -m unittest discover server` |
| The dictionary's tool | `python3 -m unittest discover tools/dictionary` |

## What features share

Two branches can only get in each other's way in these files, so a branch changes as little of them as possible:

- `src/data/`: what is stored, and how
- `src/shared/`: colors, buttons and other parts that every screen uses
- `src/app/`: which address shows which screen
- `worker/src/index.ts`: which request goes where
