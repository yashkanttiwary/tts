# Tiwary Voice Studio

Turn scripts, notes, documents (PDF, DOCX, TXT, MD), and images into natural speech using Google Gemini speech and multimodal models (`@google/genai`).

## Features
- **12 Studio Voices & Instant Auditions**: `Puck`, `Kore`, `Charon`, `Fenrir`, `Zephyr`, `Aoede`, `Leda`, `Orus`, `Sulafat`, `Gacrux`, `Enceladus`, and `Achernar` with `All / Female / Male` filtering. Pre-recorded `.wav` auditions in `/public/samples/voices/` play instantaneously without consuming API quota, falling back cleanly to live synthesis when needed.
- **Languages & Quick Styles**: Supports English, Hindi (`हिन्दी`), and Hinglish (`Bilingual`), plus one-click style presets (`YouTuber`, `Tech Reviewer`, `Storyteller`, `News Anchor`, `Excited`, `Whisper`) or custom style direction.
- **Multi-Speaker Casting**: Automatically parses dialogue by speaker using Gemini and assigns distinct voices per character.
- **Document & Image Import**: Local client-side extraction for `.pdf`, `.docx`, `.txt`, `.md`, plus Gemini Vision OCR or offline device OCR (`tesseract.js`) for images.
- **Resilient Long-Script Studio**: Chunks up to `500,000` characters in a Web Worker, streams live audio monitoring (cleanly isolated from finished playback and auditions), supports Smart Key Pool RPM rotation, and exports lossless `.wav` audio (full track or per-take segments).

## Run Locally

**Prerequisites:** Node.js 20+ (tested on Node 22)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Set `GEMINI_API_KEY` in `.env` (or connect personal API key(s) in the app UI via **Connect API**):
   ```bash
   GEMINI_API_KEY=your_gemini_api_key
   ```
3. Start the full-stack studio server on port `3000`:
   ```bash
   npm run dev
   ```
   Or build and run in production mode:
   ```bash
   npm run build
   npm start
   ```

## Deploy to Vercel

All `/api/gemini/*` endpoints run as Vercel Serverless Functions via `/api/gemini/[route].ts` + `/api/_lib/geminiApi.mjs` paired with `/vercel.json`.

1. Push this repository to GitHub and import it in Vercel (Framework Preset: **Vite**).
2. *(Optional)* Add `GEMINI_API_KEY` under **Project Settings → Environment Variables** if you want the app ready without requiring visitors to enter their own key in **Connect API**.
3. Deploy — `/api/gemini/tts`, `/api/gemini/status`, `/api/gemini/models`, `/api/gemini/detect-speakers`, `/api/gemini/ocr`, and `/api/gemini/verify-key` execute automatically on Vercel.
