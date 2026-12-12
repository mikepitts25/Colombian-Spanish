# Boyacá and listening review

**Candidate content for local review.** No entry here grants editorial clearance, audio clearance, distribution rights or permission to sell.

## Language

The 20 new cards use [Hernán Alejandro Olano García, Boyacensismos, Academia Boyacense de la Lengua, 2015](https://956fm.boyaca.gov.co/wp-content/uploads/2022/04/BOYACENSISMOS.pdf) as a lexical reference. The English glosses, examples, situations and conversation are new teaching material. The source includes traditional and older forms. It cannot establish current frequency, exclusivity to Boyacá or how a first-time visitor would sound.

| Cards in deck order     | Source entry numbers in the same order |
| ----------------------- | -------------------------------------- |
| boy-001 through boy-005 | 106, 93, 88, 2, 12 (second sense)      |
| boy-006 through boy-010 | 15, 24, 25, 47, 62                     |
| boy-011 through boy-015 | 66, 67, 101, 110, 8                    |
| boy-016 through boy-020 | 39, 51, 49, 99, 9                      |

Ask a Boyacá speaker to compare the examples with current speech in Tunja and outside the city. Distinguish active use, recognition only and outdated expressions. Check warmth and social distance with _sumercé_, the café context of _perico_, whether _una mincha_ feels natural, and local alternatives. Check the market and weather prompts independently. Keep the notes for food and daily life distinct from slang. Preserve stable card IDs when revising.

## Review offline

Run `npm run content:player -- boyaca` for the [20 cards](boyaca-listening-review.html), `npm run content:player -- dialogue` for [16 conversation recordings](dialogue-listening-review.html), or `npm run content:player -- all` for [the combined packet](all-listening-review.html). The HTML files are local generated outputs. Review regional labels, register, both cue languages and the example. Choose text and listening decisions separately. Play each recording through before accepting audio. Technical playback alone cannot establish that a person heard the clip or judged it correctly. Download the notes before closing and use Resume to reopen them with the same packet. The player checks IDs, content fingerprints, cues and clip hashes before replacing any entries. Retain the original notes if a changed packet requires fresh review. Follow the [release workflow](RELEASE_WORKFLOW.md) separately for attributed acceptance.

Review each conversation in order with the app as well as in the packet. Check both languages, accepted alternatives and the follow-up after an unmatched answer. The fourth recording in each group is a clarification. The general noise clarification also covers the driver and lunch closing turns. A nonmatch can be a valid expression outside the authored list. No speech recognition or regional accent assessment is performed.

## Audio provenance

ElevenLabs voice `tTQzD8U9VSnJgfwC6HbY` generated all 20 new word clips and the 16 conversation clips. The initial word batch used `eleven_multilingual_v2`. Two short clips, boy-001 and boy-019, were replaced after listening. These replacements and the conversation used `eleven_flash_v2_5` with Spanish specified, stability 0.6 and similarity 0.75. This is one generated voice. Check actual device playback and confirm commercial rights before distribution.

The source of the lines is `src/exercises/dialoguePacks.json`. The app uses recordings 1 through 3 for the prompts and 4 for the follow-up. Each SHA-256 entry in `dialogue-recordings.json` binds the UTF-8 spoken text, a zero byte and the MP3 bytes. Run `npm run validate:data` to catch swapped or changed files. After listening to a replacement, compare the affected entries with the output of `dialogueHashes(process.cwd())` from `scripts/check-dialogue-audio.js`. Update only the verified pairs. Hashes establish file identity only.
