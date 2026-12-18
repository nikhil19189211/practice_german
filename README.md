# GoetheMeister — A1 to C2 Goethe German Practice Platform

A complete, step-by-step Goethe-Zertifikat German learning and exam preparation platform spanning **A1, A2, B1, B2, C1, and C2 (GDS)**, built for the **Cloudflare Workers + D1 Free Plan**.

## Features
- **All 46 Official Goethe *Themenbereiche* + 6 Level Capstone Mock Exams (A1–C2)**
- **6 Modules per Topic**:
  1. **Wortschatz (Vocabulary)** — german.net-style color-coded reference tables (`der`/`die`/`das`), flashcards, multiple choice, article/collocation drills, and contextual cloze typing.
  2. **Übersetzung (EN → DE Translation)** — Level-wise sentence translation with German keypad (`ä ö ü ß`), capitalization/umlaut diagnostics, and grammar hints.
  3. **Lesen (Reading)** — Goethe-authentic reading formats with highlighted text evidence on review.
  4. **Hören (Listening)** — Browser-native German (`de-DE`) Text-to-Speech dialogues (`0.8× / 1.0×` speed, replay cap mode, post-submit transcripts).
  5. **Schreiben (Writing)** — Guided Goethe prompts with live `Inhaltspunkte` coverage, word counter, rubric evaluation, and model responses.
  6. **Sprechen (Speaking)** — Cue cards, examiner TTS prompt, microphone recording + playback, live `de-DE` SpeechRecognition transcript, rubric scoring, and model audio.
- **3 Difficulty Tiers per Module**: *Leicht (Easy)* → *Mittel (Intermediate)* → *Schwer (Hard)*.
- **Strict Step-by-Step 85% Progression Gate**: No jumping levels, topics, modules, or difficulty tiers without scoring **≥ 85%**, enforced both in the UI and server-side in Cloudflare D1.
- **Motivation & Retention**: XP, ranks, daily streaks, daily XP goals, achievement badges, Mistakes Vault (*Fehler-Tresor*), and JSON backup export.

## Local Development (Cloudflare Workers + D1)
1. Install dependencies:
   ```bash
   npm install
   ```
2. Apply local D1 migrations:
   ```bash
   npm run db:migrate:local
   ```
3. Ensure `.dev.vars` contains a local `JWT_SECRET` (already initialized for local dev).
4. Start Vite + Cloudflare Workers runtime:
   ```bash
   npm run dev
   ```

## Tests & Checks
```bash
npm test
npm run typecheck
npm run build
```

## Deploying to Cloudflare (Free Plan)
1. Create a D1 database:
   ```bash
   npx wrangler d1 create goethemeister-db
   ```
2. Update `database_id` in `wrangler.jsonc` with your created D1 ID.
3. Apply remote migrations & set `JWT_SECRET`:
   ```bash
   npx wrangler d1 migrations apply DB --remote
   npx wrangler secret put JWT_SECRET
   ```
4. Deploy:
   ```bash
   npm run deploy
   ```
