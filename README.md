# VaaniBridge — Multilingual Civic & Form Simplifier

**Track 8: Open Initiative** (`OPEN TRACK · YOUR IDEA`)  
*Built with zero external npm dependencies using Node.js v22 built-ins (`http`, `fs`, `path`, `crypto`, `node:test`, `node:assert`).*

VaaniBridge helps citizens decode intimidating legal, municipal, medical, and banking notices into plain language, an actionable checklist, a jargon-free summary in their preferred Indian language, and an audio-ready speech script.

---

## Sarvam AI Products Integrated

| Product | Endpoint | Role in VaaniBridge |
| --- | --- | --- |
| **Sarvam-M** | `https://api.sarvam.ai/v1/chat/completions` | Breaks dense civic, legal, rental, medical, and banking notices into plain English summaries, extracted deadlines/amounts, jargon explanations, and step-by-step checklists. |
| **Mayura Translate** | `https://api.sarvam.ai/translate` | Translates the plain-language summary, action checklist, and audio script into Hindi, Tamil, Telugu, Kannada, Marathi, or Bengali (`hi-IN`, `ta-IN`, `te-IN`, `kn-IN`, `mr-IN`, `bn-IN`). |
| **Bulbul TTS** | `https://api.sarvam.ai/text-to-speech` | Synthesizes natural Indian-language speech audio (`bulbul:v2`) from the translated civic summary so citizens can listen rather than struggle with dense fine print. |

---

## Features

- **Zero-dependency Node.js v22 server** (`server.js`) serving both static assets (`public/`) and REST APIs (`/api/*`).
- **Dual Mode Operation**:
  - **Live Sarvam AI Mode**: Activated automatically when `SARVAM_API_KEY` is set.
  - **Built-in Simulation Mode**: Works immediately out-of-the-box without an API key—extracting real dates, rupee amounts, legal/civic jargon, step-by-step checklists, and localized Indian-language translations & speech scripts.
- **Interactive Multilingual Civic UI** (`public/index.html`, `public/styles.css`, `public/app.js`):
  - Paste any notice or load curated civic templates (Municipal Property/Water Notice, Residential Lease Addendum, Hospital Discharge & Insurance Notice, Bank KYC & Lien Warning).
  - Switch between 6 Indian languages (`hi-IN`, `ta-IN`, `te-IN`, `kn-IN`, `mr-IN`, `bn-IN`).
  - Interactive Action Checklist with persistent completion state saved to `data/store.json`.
  - Audio & Speech-Script Preview (plays synthesized Bulbul WAV audio in Live mode, or interactive Web Speech / guided read-aloud preview in Simulation mode).

---

## Quick Start

### 1. Run in Local Simulation Mode (No API key required)

```bash
npm start
```

Open [http://localhost:3008](http://localhost:3008) in your browser.

### 2. Run with Live Sarvam AI APIs

Set `SARVAM_API_KEY` before starting the server:

**PowerShell (Windows):**
```powershell
$env:SARVAM_API_KEY = "your_sarvam_api_key_here"
npm start
```

**Bash (macOS/Linux):**
```bash
SARVAM_API_KEY=your_sarvam_api_key_here npm start
```

Optional environment variables:
- `PORT` — HTTP port (default: `3008`)
- `DATA_FILE` — Custom JSON persistence path (default: `./data/store.json`)

### 3. Run Tests

```bash
npm test
```
