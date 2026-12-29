# VaaniBridge — Multilingual Civic & Form Simplifier

> **Track 8: Open Initiative** (`OPEN TRACK · YOUR IDEA`)  
> *Built with zero external npm dependencies using Node.js v22 built-ins (`http`, `fs`, `path`, `crypto`, `node:test`, `node:assert`).*

VaaniBridge helps Indian citizens decode intimidating legal, municipal, medical, and banking notices into plain language, an actionable checklist, a jargon-free summary in their preferred Indian language, spoken Bulbul v4 audio, and interactive follow-up Q&A.

---

## Sarvam AI Deep Integration

| Sarvam Capability | Model / Endpoint | Role in VaaniBridge |
| --- | --- | --- |
| **Civic Document Decomposition** | `sarvam-105b` (`/v1/chat/completions`) | Breaks dense notices into plain English summaries, extracted amounts/dates/references, jargon buster terms, and action checklists (`POST /api/simplify`). |
| **Citizen Follow-Up Q&A** | `sarvam-105b-conversations` (`/v1/chat/completions`) | Answers citizen questions about the active notice in plain, reassuring language (`POST /api/ask`). |
| **Multilingual Translation** | `mayura:v1` + `sarvam-translate:v1` fallback (`/translate`) | Translates the summary, action checklist, speech script, and Q&A answers into Hindi, Tamil, Telugu, Kannada, Marathi, or Bengali. |
| **Citizen Audio Narration** | `bulbul:v4-flash` (`/text-to-speech`) | Synthesizes natural Indian-language WAV audio of the translated notice and checklist so anyone can listen rather than struggle with fine print. |
| **Voice & Triage Drawer** | `sarvam-prism`, `saaras:v4` | Embedded **Sarvam AI Studio** drawer (`public/sarvam-widget.js`) for voice dictation and civic urgency classification (`/api/sarvam/*`). |

When `SARVAM_API_KEY` is unset or offline, VaaniBridge runs in full **Local Simulation Mode** with regex fact extraction, jargon definitions, and localized templates.

---

## Quick Start

```bash
npm start
```

Open **http://localhost:3008** in your browser.

### Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3008` | HTTP port |
| `SARVAM_API_KEY` | *(unset)* | Enables Live Sarvam AI mode (auto-loaded from `.env`). |
| `DATA_FILE` | `./data/store.json` | Custom JSON persistence path |

---

## 2-Minute Demo Walkthrough

1. **Pick a Sample Notice**: Click one of the **Quick Samples** (e.g., *Water Bill Arrears* or *Bank KYC Warning*) and select a **Target Indian Language** (`Hindi`, `Tamil`, `Telugu`, `Kannada`, `Marathi`, or `Bengali`).
2. **Simplify, Translate & Synthesize**: Click **Simplify & Translate** to run the 3-stage Sarvam pipeline (`sarvam-105b` → `mayura:v1`/`sarvam-translate:v1` → `bulbul:v4-flash`).
3. **Listen & Check Off Steps**: Play the generated **Bulbul TTS** audio player, inspect the **Jargon Buster** and **Key Facts Strip**, and check off items in the **Action Checklist**.
4. **Ask a Follow-Up Question**: Under **Ask About This Notice**, type *"What happens if I miss this deadline?"* to get a translated plain-language answer (`POST /api/ask`).
5. **CLI Smoke Test**:
   ```bash
   curl -X POST http://localhost:3008/api/simplify \
     -H "Content-Type: application/json" \
     -d '{"title":"Water Notice","text":"FINAL NOTICE: Pay Rs. 4,500 arrears within 5 days or supply will be disconnected.","targetLanguage":"hi-IN"}'
   ```

---

## Running Tests

```bash
npm test
# Optional live Sarvam SDK check:
python sarvam_test.py
```

---

## Project Structure

```text
08-open-initiative/
├── package.json
├── README.md
├── server.js                 # HTTP server, 3-stage Sarvam pipeline, Q&A API, simulation fallback
├── sarvam-suite.js           # Unified Sarvam AI client
├── sarvam_test.py            # Python SDK live sanity check
├── .env.example
├── data/store.json
├── public/
│   ├── index.html
│   ├── styles.css
│   ├── app.js
│   └── sarvam-widget.js
└── tests/app.test.js
```
