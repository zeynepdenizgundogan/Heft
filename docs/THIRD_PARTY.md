# Third-party material

## Agent skills in `.claude/`

Copied at pinned commits by `tools/vendor-skills.sh`. They guide development only and are not part of the app.
License texts are in `.claude/licenses/`.

| Source | Commit | License | What we took |
| --- | --- | --- | --- |
| [multica-ai/andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills) | `2c606141936f1eeef17fa3043a72095b4765b9c2` | MIT, stated only in the README. The repo has no license file. | karpathy-guidelines |
| [obra/superpowers](https://github.com/obra/superpowers) | `522986dabe61efd8bee711a6ffe30df679cf6195` | MIT | writing-plans, executing-plans, test-driven-development, systematic-debugging, verification-before-completion, requesting-code-review |
| [mattpocock/skills](https://github.com/mattpocock/skills) | `6634aff3416b6cd9cc6ac825ab68349096ff35eb` | MIT | codebase-design, domain-modeling, code-review, handoff, grill-me, grilling (grill-me needs it) |
| [affaan-m/everything-claude-code](https://github.com/affaan-m/everything-claude-code) | `e742e243f7cd73ce93a1132b435853f3d35e076c` | MIT | react-native-patterns, typescript-patterns, react-testing, react-performance, accessibility, e2e-testing, React Native rules |
| [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | `8b5fb8cac306bca82d2842e99231f3ff561955ef` | MIT | ui-ux-pro-max |
| [JuliusBrussee/caveman](https://github.com/JuliusBrussee/caveman) | `95227c7c981aa64e97c2398cb3d704e2612fe4b7` | Apache-2.0 | caveman |
| [vercel-labs/agent-browser](https://github.com/vercel-labs/agent-browser) | `4afc37cda839e2b6c6811c8967cfea98e8193492` | Apache-2.0 | agent-browser (the instructions, not the command-line tool) |
| [vercel-labs/skills](https://github.com/vercel-labs/skills) | `cf40f6eb937e8ec9212250622e95d59b276f6802` | MIT | find-skills |
| [github/awesome-copilot](https://github.com/github/awesome-copilot) | `72b50b3a8e3730d0d4f715cb8202740894414f74` | MIT | anti-ui-slop |
| [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | `18e8440f8e9eebe072fe1617bf19af957e942a97` | MIT, stated only in the README. The repo has no license file. | web-design-guidelines |
| [anthropics/skills](https://github.com/anthropics/skills) | `719bc4d770751e89b8937629f83a2f87bcdef070` | Apache-2.0, in the skill's own folder. Its fonts use the SIL Open Font License. | canvas-design |
| [OthmanAdi/planning-with-files](https://github.com/OthmanAdi/planning-with-files) | `82adfce16fc17cafae3b4c1d6999208fe8645a7c` | MIT | planning-with-files |
| [nidhinjs/prompt-master](https://github.com/nidhinjs/prompt-master) | `b9f82f6173b93bc6a2663c131262aa49150ca045` | MIT | prompt-master |
| [heydamir/unslop](https://github.com/heydamir/unslop) | `7b01aa91a3f0074dadc00d6d4b3d098ab12dcbfd` | CC-BY-4.0, by Damir Sokolovsky | unslop |

## In the podcast helper

Installed on the server, not copied into this repo.

| What | License |
| --- | --- |
| Whisper large-v3-turbo (speech recognition model) | MIT |
| Word meanings, base forms and articles: Wiktionary, prepared by the Langle project (`@langle/de` and `@langle/de-en`, version 2026.1218.0) | CC BY-SA 4.0 |
| Gradio, Transformers | Apache-2.0 |
| PyTorch | BSD-3-Clause |

## In the dictionary on Heft's server

`worker/dictionary/`, made by `tools/dictionary/build.py` on 2026-12-24. The word forms in `forms/` are made by `tools/dictionary/forms.py`. The app names both sources below every word.

| What | License |
| --- | --- |
| Meanings, cases and prepositions: English Wiktionary, prepared by [Wiktextract](https://github.com/tatuylonen/wiktextract). Shortened and sorted. | CC BY-SA 4.0, and so are these files |
| Word forms with their base form and short meaning, in `forms/`: Wiktionary, prepared by the Langle project (see above) | CC BY-SA 4.0, and so is this file |
| Example sentences and their English: [Tatoeba](https://tatoeba.org) | CC BY 2.0 |

## In the app

| What | License |
| --- | --- |
| [pdf.js](https://github.com/mozilla/pdf.js) 6.5.438, on the site only. Its folder `pdfjs/` has the licenses of its fonts and picture formats. | Apache-2.0 |
| [tesseract.js](https://github.com/naptha/tesseract.js) 7.0.0 and its core, on the site only, in `tesseract/` | Apache-2.0 |
| What Tesseract knows about German: `deu.traineddata` (`best_int`) from [tessdata](https://github.com/naptha/tessdata), package `@tesseract.js-data/deu` 1.0.0 | Package: MIT. Data: Apache-2.0 |
| Literata, Atkinson Hyperlegible Next (fonts) | SIL Open Font License 1.1 |
| Feather (icons) | MIT |
