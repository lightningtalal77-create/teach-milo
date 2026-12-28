# Teach Milo

Milo copied your notes and got stuff wrong. Teach him in your own words, and his report card shows what you really understand, and what you quietly agreed with.

- **Coursebook mode:** paste notes or upload a PDF, .txt or .md file. Milo finds topics, misremembers a fact from each one, and quizzes you back. No AI: headings + RAKE keyword extraction + word flips and term swaps.
- **Physics pack:** six hand-written force-and-motion misconceptions, with tested rules.
- **Optional:** paste your own Anthropic API key and Claude writes Milo's mistakes instead. Off by default.
- No account and no tracking. Every verdict shows the exact phrases it was based on.

**Try it:** https://lightningtalal77-create.github.io/teach-milo/

Built for [ConstructEd 2026](https://constructed-2026.devpost.com/).

## Run it

Serve the folder with any static web server, for example:

```
python -m http.server 8000
```

then visit http://localhost:8000. It works as-is on GitHub Pages. PDF upload loads Mozilla's pdf.js from a CDN the first time it's used.

## How Milo works

1. **Topics** come from headings (title-case lines, numbered lines, markdown `#`), or from the strongest key phrases if there are none (`js/textbook.js`).
2. **Key terms** come from RAKE (Rapid Automatic Keyword Extraction). Only recurring, non-generic terms are used.
3. **Milo's mistake:** pick a good fact sentence, then flip a meaning-reversing word (about 60 pairs) or swap a key term for another one from the notes.
4. **Judging** (`js/matcher.js`): look for phrases that show the correct idea and phrases that back the mistake, ignoring negated, corrected or quoted ones. If unsure, Milo asks a follow-up, then "which one do you mean?"
5. **Quiz-back:** a fill-in-the-gap question from a different sentence in the same topic.
6. **Report card:** Fixed / Partly fixed / Agreed with Milo / Not addressed.

## Evaluation

```
node eval/run-eval.js all
node eval/coursebook-check.js
```

- **Physics pack:** 72 hand-labelled explanations, split into a tuning half and a held-out half that was run once. Held-out: 33/36 matched the hand label (92%), with 0 confidently wrong verdicts. See `eval/results.md`.
- **Coursebook mode:** on two sample texts, all 13 generated mistakes are false according to the notes, 9 of 13 read naturally, and 78/78 template replies were judged as expected. See `eval/coursebook-check.md`.

## Files

| Path | What it is |
|---|---|
| `index.html`, `styles.css` | The page |
| `js/textbook.js` | Reads notes: topics, RAKE key terms, Milo's mistakes, quiz-back questions |
| `js/matcher.js` | The rule-based explanation reader |
| `js/concepts.js` | The physics pack |
| `js/milo.js` | Milo's animated SVG moods and confetti |
| `js/claude.js` | Optional: Claude writes Milo's mistakes (only with the user's own API key) |
| `js/app.js` | Conversation flow and report card |
| `js/sample.js` | Script for "Watch a sample" |
| `samples/` | Sample notes |
| `eval/` | Test sets, evaluation scripts and results |

## AI disclosure

Code was written with help from Claude (Anthropic) via Claude Code. The app's core features use no AI. The optional Claude mode calls the Claude API only with a key the user provides.
