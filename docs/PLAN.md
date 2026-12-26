# Plan

A phase starts only after the owner has approved the one before it. The app is for the owner's own use for now. It must cost nothing: no paid service, no API key, no Apple membership.

1. **Skeleton, design, live preview**: done and approved
2. **Podcasts**: done and approved
   - Type a podcast's name, pick an episode, get a transcript made by free speech recognition
   - Preparing shows its steps, and an error gives the reason and a way to try again
   - An episode plays from the internet. A download button in the Library keeps its audio on the device, for listening offline. Without it, the episode can still be read offline, and words can be saved.
   - The current sentence is marked and the page follows it. Who scrolls by hand can look around: 5 seconds after that, the page goes back to the sound by itself.
   - A small play mark left of each sentence plays from there. Tapping a word pauses and opens the word sheet, and closing it goes on playing.
   - Five speeds, from 0.5× to 1.5×. An episode always opens at normal speed.
   - English meanings come from a free dictionary where it has the word
   - **A tapped word** (done): looked up on Heft's server. Up to three meanings, each with its cases and prepositions, whether it is reflexive, and an easy sentence with its English.
     - The meaning that goes with a preposition of the sentence comes first. Either part of a separable verb shows the whole verb.
     - What the dictionary does not say is left out. "Open in PONS" and "My notes" are for that.
     - The Words list shows the same for a saved word, also without internet.
   - Podcasts have their own section in the Library tab, with the episodes below the name of their podcast. Today shows "Continue listening".
   - Only chosen episodes are kept. Deleting one removes its audio and transcript, and saved words stay.
   - Add the site to the home screen of the iPhone and iPad, and open it without internet
   - **Account** (done): Heft opens with a log-in page. Sign up works once, for the owner only.
     - The owner decides on that page whether to stay signed in. Without it, Heft asks again after it was closed.
     - Logging in needs internet. When signed in, everything works offline as before.
     - Log out is behind an account button on Today. It deletes nothing.
   - **The same on every device** (done): saved words, episodes and the place in an episode go through Heft's own server
     - It happens by itself, when Heft opens and after a change. What is done without internet is sent later.
     - An episode is prepared once. Its transcript goes to every device by itself. Its audio is never kept on the server.
     - Deleting asks: "Remove download" removes only the audio from this device, "Delete everywhere" removes the episode. Without a download there is only the second.
3. **Books and sentences**: approved, in progress. Each part is a branch of its own.
   - `feature/test-links`: every branch has an address where the owner can try it before it is merged
   - `feature/notebook`: the Words tab becomes "Notebook", with the sections "Words" and "Sentences"
     - Holding a finger on a text marks as much of it as the owner wants. "Add to notebook" keeps it, with a note if they like and where it is from. A short tap opens the word, as before.
     - What was kept stays marked in the text. A sentence starts yellow. A word has no color until the owner picks one. Colors are the same on every device.
     - Deleting an episode or a book never deletes words or sentences. Only the owner does, in the notebook.
   - `feature/books`: the owner's own PDFs
     - Added in Heft and kept on Heft's server, at most 5 GB together. Library shows how much is used. Deleting one in Heft deletes it everywhere.
     - A book comes to a device only when the owner downloads it, and "Remove download" makes the room free again
     - Tapping a word works as in a transcript. The page is remembered on every device.
   - `feature/book-reader`: books in a reader of Heft's own instead of PDF pages
     - The text and pictures of the book, with a text size and dark mode, without page numbers and running titles
     - Page by page or by scrolling. Every device remembers which. "Original page" shows the page as it was printed, with internet.
     - Scanned books too: the device that adds one reads its words once, while Heft stays open
     - Only books that are read from front to back. Textbooks came later, see `feature/textbooks`.
   - `feature/book-highlights`: marking and colors in books, as in texts and episodes
   - `feature/grammar`: an open sentence in the notebook shows its grammar, with a short explanation in English. By rules in the app, without internet, key or cost. A trial: the owner decides whether it stays.
   - `feature/textbooks`: books with exercises. Built as a proposal, for the owner to keep or to throw away.
     - A page with gaps to write in, a table or columns stays as it was printed. The stories in the same book are still text.
     - Its words can be tapped, marked and kept, as in a text. A button enlarges the page.
     - Heft decides it page by page when the book is added, also for scanned books
     - Writing in the gaps is not part of it
4. **Exercises**: B1 level, explained in English, on the topics of the owner's books and on past mistakes. Must work without a paid key.
5. **Google Drive sync**: replaced by Heft's own server, which keeps words and episodes the same on every device
6. **iPad pencil**: a lined notebook, and drawing on PDF pages. Starts with a small test of how smooth the pencil feels.

Phases 4 to 6 are approved as an outline. They are discussed again after phases 2 and 3.

Later: a version to sell.

Also later, a known risk that is accepted for now: podcasts that change their ads may shift the sentence times. The site puts ads at any place in some copies of an episode and not in others. Heft asks for several copies and plays one that is as long as the podcast says, so this happens only when none of them is.

## How podcasts are prepared

A web page can't run Python, so `server/` does it on Hugging Face's free ZeroGPU hardware. The owner never sees it. Tried with a real 31 minute episode: the free account allows it, it took 33 seconds (15 of them on the GPU, of 5 free minutes a day), and the transcript has no gaps. The owner read the transcript and is happy with its quality. If it ever stops working, the same Python runs on the owner's Windows computer and the app opens the finished file.

## If the app is ever sold

Podcast transcripts and exercises made from the owner's books are `personal`. They can't be sold without permission from their owners.
