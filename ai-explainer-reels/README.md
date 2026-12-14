# ai-explainer-reels

Daily Hinglish AI explainer reels (9:16, 60–100 s) for Instagram. Research → script JSON → ElevenLabs voice + word timestamps → Remotion render with word-timed captions → caption text. The repeatable run is the skill in `skill/ai-explainer-reel/SKILL.md`; the look and storytelling rules are in `docs/style-spec.md`.

## Layout

| Path | What |
| --- | --- |
| `src/` | Remotion project: `theme.ts` (palette, font, layout), `Background.tsx` (act gradients, grid floor, streaks, sunburst), `Reel.tsx` (scene cuts and caption chip on word timestamps), `scenes/` (the 13 reusable scene components and the cast of 3 characters) |
| `scripts/research.ts` | Fresh items from the AI blogs, HN, HF papers, GitHub trending, Reddit → `candidates.json` |
| `scripts/validate.ts` | Checks `script.json` against the schema and style rules (title length, acts, sources on every number, ending) |
| `scripts/align.ts` | `voice.mp3` + `words.json` → `timeline.json` (fits ≤ 99 s, -14 LUFS, script↔transcript word alignment, caption chunks ≤ 2.5 s) |
| `scripts/render.ts` | Renders `episodes/<ep>/<ep>.mp4` (or `--stills` for a quick check) |
| `scripts/caption.ts` | `caption.txt` with hook, body, CTA, source links and 3–5 hashtags |
| `episodes/<ep>/` | One folder per episode: `shortlist.md`, `script.json`, `voiceover.txt`, `words.json`, `voice.mp3`, `timeline.json`, `caption.txt`, the MP4 |

This folder lives inside the reel-poster repo (`klaw2001/reel-poster`, folder `ai-explainer-reels/`). Run everything from this folder. Past topics are in `episodes/TOPICS.md`.

## Run

```bash
npm ci   # Node 20+, ffmpeg and ffprobe on PATH
NODE_USE_ENV_PROXY=1 npx remotion browser ensure
npm run validate -- --ep <ep>
# voice + timestamps come from the ElevenLabs connector (see the skill)
npm run align -- --ep <ep>
npm run render -- --ep <ep>
npm run caption -- --ep <ep>
npm run studio   # optional: Remotion Studio for tweaking scenes
```

Voice: ElevenLabs "Akash - Warm Hindi Storyteller" (`5dSM8gaeKtuUewMUJSYl`), model `eleven_v4`. Font: Poppins (bundled in `public/fonts`).

Nothing here posts to Instagram. Posting is a separate, approval-gated step: the reel goes into `../queue/<ep>/` and reel-poster's Actions take it from there.
