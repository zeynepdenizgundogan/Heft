# Decisions

## Packages

| Package | Why |
| --- | --- |
| `expo`, `react`, `react-native` | The platform, SDK 58 (current stable) |
| `expo-router` | Navigation from the file structure |
| `expo-constants`, `expo-linking`, `@expo/metro-runtime`, `react-native-screens`, `react-native-safe-area-context` | Required by `expo-router`. The last one also gives us safe areas. |
| `expo-sqlite` | Storage on phones |
| `expo-font`, `@expo-google-fonts/literata`, `@expo-google-fonts/atkinson-hyperlegible-next` | The two typefaces as files inside the app (SIL Open Font License) |
| `@expo/vector-icons` | Icons. Only the small Feather set (MIT) is bundled. |
| `expo-splash-screen`, `expo-status-bar` | No flash at start, readable status bar |
| `expo-system-ui` | Android ignores the dark mode setting without it |
| `expo-audio` | Plays podcast episodes on phones and on the web |
| `expo-file-system` | Keeps the audio of an episode as a file on phones |
| `react-dom`, `react-native-web` | The web preview |
| `jest`, `jest-expo`, `@react-native/jest-preset`, `@testing-library/react-native`, `test-renderer` | Unit and component tests |
| `fake-indexeddb` | Runs the web storage in unit tests |
| `@playwright/test` | Tests the exported preview in Chrome and WebKit |
| `eslint`, `eslint-config-expo`, `typescript`, `@types/*` | Static checks |

`overrides` in `package.json` pins reanimated, worklets and gesture-handler. We don't use them, but `expo-router` pulls them in, and npm would pick versions that don't match Expo Go.

## Architecture

- **Two storage implementations, one interface.** `expo-sqlite` on the web needs headers GitHub Pages can't send. The SQLite code runs against Node's built-in SQLite in tests.
- **IndexedDB opens a connection per operation**, because Safari can drop a long-lived one in the background.
- **The web preview is a single page** (`web.output: "single"`). `404.html` is a copy of `index.html`, so reloading a deep link works on GitHub Pages.
- **Our own bottom sheet** on React Native's `Modal`, instead of a sheet library.
- **The article is part of the word** ("der Bahnhof") and is read from it. There is no second field that could disagree.
- **The same word can be saved with different meanings**, because many German words have several.
- **Saving twice in one sheet corrects the word** instead of adding a second one.
- **Bundled content is not copied into the database.** Imported files come in phase 3.
- **One file may use the network**: `src/data/heftServer/ask.ts`. Lint allows it there and nowhere else. It talks only to Heft's own server.
- **The web version opens offline through a service worker** that keeps all of the app's own files. A new version replaces them the next time the app is opened with internet. It ignores every other address.
- **The listen screen checks the start position again once the sound plays**, because iPhones may ignore it before that.
- **Podcasts are prepared by a small Python server** (`server/`), a private Space. Private, so nobody else can use it or read the transcripts.
- **The transcript comes back to the sound by itself**, 5 seconds after the last scrolling by hand, and at once with Play. The owner doesn't want to look for the place. Before, one short scroll ended the following for good. While the sound is paused, for example for an open word, the page stays where it is.
- **The audio is passed on by Heft's server and never kept there.** Podcast sites often don't let a web page download their files. They may also give another copy, with other ads, to each listener. A link stays with one copy, so seeking works.
- **The server looks for a copy without inserted ads**, because the transcript's times fit only that one. An ad makes a copy longer than the feed says, so the server asks for up to 12 copies, a few bytes of each, and takes the shortest. Easy German's site chooses the copy by the listener's address and the name of the program, so each question has another name. With one name, all 12 could be the same copy with an ad. It found one in 16 of 16 tries with Easy German, in 0.5 to 4.5 seconds. When all have an ad, it takes the shortest.
- **The audio player gets a signed link** that opens one file for 12 hours, because it can't send the owner's token. The signature is made with the Hugging Face token, so there is no new secret and nothing to store.
- **Heft asks for that link when an episode opens, not when Play is tapped.** iPhones let the sound start only right after a tap.
- **The server looks up the audio's address in the podcast's feed each time**, so an episode needs no new field and old ones play too. A Durable Object does it, because a long feed takes more computing than a free Worker has.
- **Heft gets a server of its own** (`worker/`), so the owner logs in with an email and password and never types a Hugging Face token. The token stays on the server.
- **Cloudflare's free plan**, because it is free for what we use and doesn't pause. Supabase pauses a free project after a quiet week.
- **The account is one Durable Object** with its own small database. Hashing a password takes longer than a free Worker may compute for one request, and a Durable Object may.
- **Only the owner's email can sign up, and only once.** Without that, anybody who finds the site could use up the free GPU time. A new value in the secret `SIGN_UP_AGAIN` opens it once more, for a forgotten password.
- **Stay signed in is the owner's choice at every log-in**, and off by default. On, the session is kept in the preferences. Off, it is in the browser's `sessionStorage`, which survives a reload but not closing Heft. A browser that reopens a closed tab brings it back, so on a shared computer log out. The server ends such a session after 7 days.
- **The files of the last version stay on the device** until the next one, because a Heft that is still open loads some of them late.
- **A session is checked only by the server**, so Heft opens offline. When the server refuses an old session, Heft shows the log-in page.
- **Logging in guards the pages, not the files on the device.** Whoever can open the browser's storage can still read them.
- **The server keeps a list of changes, and devices compare ids.** An item's content never changes, and a removed id never comes back. A corrected word gets a new id. So no clock has to be right, and sending something twice is harmless. Only the place in an episode is different: the latest listening wins.
- **A device finds its own changes** by comparing what it has with what it last had in common with the server. Nothing has to be written down when a word is saved or deleted.
- **The same word saved on two devices is kept once**, when its meaning, notes and colors are the same too. The same goes for an episode.
- **Each episode has a small database of its own on the server**, which holds its transcript.
- **A transcript that no device has listed as an episode is deleted after a day.**
- **Deleting an episode clears its files before it is written down.** A full Cloudflare database refuses everything new, and this way there is room again. An upload that does not fit is cleared at once.
- **A device notes what it is about to send.** When the answer gets lost, it still knows that the server may have it, so a word that is deleted after that stays deleted.
- **Opening Heft asks the server for changes, but never waits for it.** Without internet it tries again every minute.
- **Heft's own server passes on only the four calls** the app needs, not every address of the helper.
- **A branch is tried on Cloudflare, not on GitHub Pages.** Pages has one address, and a second app on it would share the real app's storage on the device. A test link has its own address, account and notebook, and is free.
- **`pdfjs-dist`** takes the text and pictures out of a PDF when a book is added, and draws its original pages. It runs only on the site, because Expo Go has nothing that can do it. The owner agreed. Its older build is used, for older iPads. Its scripts for forms in a PDF are left out.
- **Books use at most 4.5 GB of the 5 GB** that are free on Cloudflare, so words and transcripts always have room.
- **Books are not part of the sync of words and episodes.** They have their own code and their own database on the device. The server's list is the only truth: a book that is gone there is deleted here at the next look. Adding and deleting a book needs internet.
- **A book is sent in pieces of 1 MB**, because Cloudflare keeps at most 2 MB in one place. The pieces hold its text, pictures and glossary first and the PDF after them, because the free server may not compute long enough to read a long one. A device downloads only the front. A book whose sending was stopped is cleared when the next one is added, so two devices can't add books at the same moment.
- **The glossary of a book is made on the device when it is added**, from one file with all German word forms. So its words have a short meaning offline too, and the server, which may only compute for a moment, has nothing to do.
- **A book is read in Heft's own reader, not as pages of a PDF.** The owner wanted text of any size, dark mode, and pictures in their place. Page numbers and running titles are left out. It is made for books that are read from front to back. Pages of textbooks are below.
- **`tesseract.js`** and **`@tesseract.js-data/deu`** read the pages of a book that are pictures. That happens once, on the device that adds the book, so it costs nothing and nobody else sees the book. It runs only on the site. The owner agreed. The smaller German file was as good as the large one in a test. A book counts as pictures when its pages have fewer than 20 letters on average. What is printed on every page, such as the stamp of a library, does not count.
- **The files of `tesseract.js` are not kept for reading without internet.** They are 5 MB, and adding a book needs internet anyway.
- **The original page is fetched from the server each time**, in the pieces it needs. The PDF would take many times the room of the text on a device.
- **Drawings made of lines in a PDF are not found**, only photos and scanned ones. In a book with text, a page that is only a picture stays a picture. "Original page" shows both.
- **A book from before the reader is read again on each device that downloads it.** Books that were already downloaded must be downloaded once more.
- **"Page by page" is divided by the browser** (CSS columns), so it is right for every font size and screen. Only one chapter, or a piece of a long one, is on the screen at a time.
- **The place in a book is a page of the PDF**, not a line, and the latest reading on any device wins. An open book moves there when Heft is opened again. While a book is open, its exact place is kept through a change of the text size, the view or the screen.
- **The dictionary is on Heft's server, not in the app**, because it is 11 MB and the owner did not want it in the app. It is 1024 small files, so looking up a word reads only a few. Cloudflare serves files for free.
- **The dictionary says only what Wiktionary says.** No facts are added by hand, because they could be wrong. For about a quarter of the 1000 most common verbs it has no cases or prepositions. The owner can write them in the notes.
- **PONS is only a link.** Its data is not free to use.
- **Which verb a word belongs to is worked out in the app when it is tapped**, so it works for old episodes too. A part such as "an" belongs to a verb when it ends the clause and both together are a verb in the dictionary. An early version of this rule was right about 95 % of the time in a test with 18,000 sentences.
- **A preposition counts as used in the sentence only when the word after it does not show another case**, when it is in the same clause, and when it does not only say when ("am Montag"). Missing one is better than claiming a wrong one.
- **When the dictionary has only another word with the same spelling, Heft shows the short meaning.** The glossary's meaning says which word it is.
- **Save waits for the dictionary, at most 6 seconds.** Otherwise "rufen" could be saved for "anrufen".
- **The example sentences are chosen by rules**: short, with common words, and with the meaning in their translation. A meaning without such a sentence has none.
- **The browser marks the text, and Heft only reads what was marked.** So the handles work as everywhere on the device, and no gesture library is needed. Phones have no way to ask what is marked in a text, so marking works on the site only for now.
- **A color belongs to a place in one text**, not to every same word. The place is kept with the word or the sentence, so deleting that takes the color away too. When an episode is deleted and prepared again it is a new text, and has no colors. The sentences stay.
- **Colors in a book need the same text on every device.** The text is made once, when the book is added, so it is. Only a scanned book from before the reader is read on each device, and its colors could be a few letters off there. Adding it again solves that.
- **In a book, "Add to notebook" takes the place of the page numbers.** If it made the text smaller, the words would move away from under the finger.
- **A page of a textbook stays as it was printed when it has gaps, a table or columns.** As text, its lines would be in a wrong order. The rules only look at where the words are (`printedPage.ts`) and whether a line to write on is drawn after them (`drawnGaps.ts`). They were tried on 20 kinds of pages, each as text and as a scan. When in doubt a page becomes text: a small table on a page full of text, or an exercise without gaps and columns. A story with words explained in the margin stays text.
- **The words of a printed page are invisible letters above its picture**, so tapping, marking and colors work as in a text. A word can be a little off its letters where the book uses unusual spaces. What is written upwards, as the name next to a photo, can't be tapped.
- **A book from before this must be added again** to get its printed pages. Its words and sentences stay in the notebook, but their colors are not in the new copy. A book from before the reader stays text, because its colors are at places of the text.
- **A printed page takes about 0.3 MB**, much more than text. Lines are drawn on every device from the same numbers, which are kept with the picture, so the server did not change.
- **"Page by page" marks only what is on the screen.** A sentence that goes on to the next screen is marked by scrolling.
- **Grammar is found by rules in the app, not by an AI.** That needs no key, no account and no internet, and it can't make up an explanation: those are written by hand, one for each of 22 topics. Where a form may mean two things, Heft says nothing.
- **How good the grammar rules are**: two random samples were read by hand. All 200 topics found in the dictionary's example sentences fitted, although two of them missed a passive. In newspaper sentences 148 of 150 fitted. The four mistakes were corrected afterwards. The rules miss a lot, such as the past of regular verbs ("öffnete"), which looks like other forms.
- **A few rare cases of marking are accepted.** A device with an older Heft that changes a word removes its color. When two devices prepared the same episode before they knew of each other, the colors of one of them are lost, not its sentences. A mark over more than about 150 lines loses its beginning, because lines far off the screen are not on the page.
- **The app tells the server what it can keep.** A device with an older Heft does not get sentences, and gets all of them after it is updated.
- **Words with different notes are different words to the server**, so the notes of two devices are never lost.
- **The server cuts the audio at quiet moments itself.** Whisper's own overlapping windows lost up to 77 seconds of speech in a row.
- **Ads the podcast's site inserts are cut before the transcript is made, the podcast's own sponsor messages stay.** That is the owner's choice. An ad is cut only when the file is longer than the feed says and both ends are certain, so no speech is lost. It works for sites that insert ads the way Easy German's does. When the ad can't be cut, the helper downloads another copy, up to five times, each time with another name. Easy German's hosts read some inserted ads themselves, after the word "Werbung", but these are inserted too: other copies don't have them.
- **The server looks up the meanings**, and sends only those of the words in the episode. A whole dictionary would make the app 25 MB larger.
- **The server keeps the latest episode.** If the phone locks while an episode is prepared, "Try again" gets the finished transcript without using GPU time again.
- **No audio from Spotify.** Its rules forbid copying.
- **Sentence times are partly a guess.** Whisper times phrases of a few seconds. A sentence that starts inside a phrase gets its time from its place in the text. Timing every word was too slow for the free GPU time.

## Design

- Colors not in the brief: `rule` (`#D3DCE6` / `#2C374A`) for ruled lines, and `backdrop` behind the sheet. `cover`, `spine` and `coverLabel` are the closed notebook of the log-in page, which the owner approved.
- A unit test checks that all text colors reach WCAG AA contrast (4.5:1).
- Words inside the text are smaller than 44 pt, because a line is only 30 pt high. WCAG exempts targets inside a sentence. All other targets are 44 pt or more.
- The red line appears only on the list of words. The other screens stay quiet.
- A word that the dictionary does not know has fields for the word and its meaning, so it can be saved too. For the others the owner writes in the notes.
- The Undo message stays until it is dismissed, so nobody has to hurry.
