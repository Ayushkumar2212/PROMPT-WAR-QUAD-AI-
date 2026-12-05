<div align="center">

# 🌾 FASAL RAKSHAK

**From Seed to Harvest — Smart Sourcing, Fair Prices, Trusted Inputs**

An ultra-lightweight, mobile-first, offline-first **single-file PWA** that protects Bihar's small & marginal farmers from overpricing, fake inputs and middlemen during the **Sourcing & Production Planning** stage.

![HTML5](https://img.shields.io/badge/HTML5-single--file-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-Vanilla-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?logo=javascript&logoColor=black)
![PWA](https://img.shields.io/badge/PWA-ready-5A0FC8)
![Node.js](https://img.shields.io/badge/Node.js-Backend-339933?logo=node.js&logoColor=white)
![REST API](https://img.shields.io/badge/REST-API-005571)
![Supabase](https://img.shields.io/badge/Supabase-Cloud%20Sync-3ECF8E?logo=supabase&logoColor=white)
![Offline](https://img.shields.io/badge/Offline-First-success)
![License](https://img.shields.io/badge/License-MIT-blue)

</div>

---

## 📖 Overview

**FASAL RAKSHAK** (meaning *"Crop Protector"*) is a zero-dependency web app built for farmers in Bihar. It runs entirely in the browser from a single `index.html` file, works **without internet**, and speaks **6 languages**. It combines a smart input-cost planner, a packet OCR overcharge detector, a trusted-seller directory, government scheme guides, a digital document vault, and **Anaj** — a ChatGPT-Voice-style multilingual AI companion that can navigate the app, fill forms and calculate plans by voice.

> **Primary UI language: English.** Regional languages (Hindi, Bhojpuri, Maithili, Magahi, Angika) are available for the interface and for Anaj's spoken replies.

---

## ✨ Key Features (Stage 01 — Sourcing)

| # | Feature | What it does |
|---|---------|--------------|
| 1 | 🌱 **Smart Seed & Fertilizer Planner** | Enter land size (Kattha/Bigha), crop, district & season → get exact certified-seed + fertilizer quantities, dosage and total cost. |
| 2 | 🏅 **Total Farmer Savings Badge** | Emerald-and-gold badge comparing **Official Govt Subsidized MRP** (Urea ₹266.50/45 kg, DAP ₹1,350/50 kg, certified seeds) against typical **local black-market / middleman prices**. Shows **"You Save ₹X on this order"** + % saved. |
| 3 | 📷 **Input Packet Scanner + OCR Overcharge Detector** | Scan/capture a fertilizer packet (camera or Gemini vision). Extracts product, brand, net weight, batch, expiry, MRP and dealer price. |
| 4 | 🚩 **Fraud & Authenticity Badges** | Three status pills + audio narration: <br>• **Price Check:** `Govt MRP Verified (Fair Price)` vs `Overcharge Alert! (Do Not Pay Extra)` <br>• **Authenticity:** `Neem-Coated / Govt Subsidized Lot Verified` vs `Unverified / Expiry Risk` <br>• **Bihar Agro-Zone:** `Approved for Selected Bihar District Soil & Season` |
| 5 | 📴 **Simulate Offline Field Mode** | One-tap header toggle → amber **"Offline Field Mode Active"** badge + banner: *"Zero internet required — serving cached Bihar Govt MRP rates, saved shopping lists, and Digital Vault offline."* Forces the offline engine for a true field demo. |
| 6 | 🎙️ **Anaj AI Voice OS** | Hands-free, continuous multilingual voice companion. Talks like a *dost* (friend), explains *why/how*, and can open any feature, fill forms and calculate plans. |
| 7 | ⚡ **One-Tap Live Demo Voice Pills** | 3 compact pills above the Anaj orb — `15 Kattha Wheat Plan`, `Verify Urea MRP`, `Open My Vault` — that trigger the *exact same* navigation, form-filling, calculation and spoken reply as live microphone speech. Perfect in noisy environments. |
| 8 | 🏪 **Trusted Sellers & Input Shops** | District-wise verified dealer directory with contact & address. |
| 9 | 🏛️ **Govt Schemes Guide** | DBT, PM-KISAN, Fasal Sahayata (FSC), KCC, Diesel Subsidy — eligibility, benefits & how to apply. |
| 10 | 🗂️ **Digital Document Vault** | Store & preview Aadhaar, ABHA, LPC, KCC documents as Base64 — 100% offline. |
| 11 | ☁️ **Supabase Cloud Sync** | Optional offline-first cloud backup of profile, vault, lists & scans. Auto-sync when online, restore on any device. |
| 12 | 🌐 **Multilingual UI** | English · हिंदी · भोजपुरी · मैथिली · मगही · अंगिका |
| 13 | 🖥️ **Backend + REST API + Mock DB** | A zero-dependency Node.js server (`server.js`) serves the app and a full REST API, backed by a file-based mock database (`db.json`). A frontend client (`api.js`) exposes it as `window.FasalAPI`. |

---

## 🔄 How It Works — Flowchart

```mermaid
flowchart TD
    A([Farmer opens FASAL RAKSHAK]) --> B{Splash}
    B --> C{Already registered?}
    C -- No --> D[Landing / Auth screen]
    D --> D1[Login / Register / Demo]
    D1 --> E[Main App Shell]
    C -- Yes --> E

    E --> T1[🌱 Seed & Fertilizer Planner]
    E --> T2[📷 Packet Scanner & OCR]
    E --> T3[🏪 Trusted Sellers]
    E --> T4[🏛️ Govt Schemes]
    E --> T5[🗂️ Digital Vault]
    E --> T6[👤 Profile]
    E --> ORB[🎙️ Anaj AI Voice Orb]

    T1 --> SAV[🏅 Total Farmer Savings Badge]
    T2 --> FRD[🚩 Fraud & Authenticity Pills]

    ORB --> CMD{Command source}
    CMD -- Mic / Typed / Demo pill --> Q{Online + API key?}
    Q -- Yes --> G[Gemini 2.5 Flash<br/>Tool / JSON Router]
    Q -- No / Offline --> L[Local Intent Engine]
    G --> ACT[Execute Action<br/>NAVIGATE · CALCULATE · SCANNER · PROFILE · READ · OPEN_SCHEME]
    L --> ACT
    ACT --> SPK[speechSynthesis<br/>spoken reply, 6 languages]
    ACT --> T1
    ACT --> T2
    ACT --> T5

    E --> NET{Internet available?}
    NET -- Yes --> SB[(Supabase Cloud<br/>table: farmers)]
    NET -- No --> LS[(localStorage<br/>offline-first)]
    LS -. sync when back online .-> SB
```

### Cloud Sync Data Flow

```mermaid
sequenceDiagram
    participant F as Farmer (Browser)
    participant LS as localStorage
    participant SB as Supabase

    F->>LS: Save profile / vault / list / scan
    LS-->>F: Instant (works offline)
    F-->>SB: Debounced upsert (1.5 s) when online
    SB-->>F: synced ✓
    Note over F,SB: On a new device → "Restore" pulls & merges cloud data
```

---

## 🏗️ Architecture

```mermaid
flowchart LR
    subgraph Browser["Single index.html (PWA)"]
        UI[UI Layer<br/>HTML + CSS tokens]
        LOGIC[App Logic<br/>Vanilla JS]
        ANAJ[Anaj Voice OS<br/>SpeechRecognition + speechSynthesis]
        OFF[Offline Engine<br/>local intent + MRP DB]
        STORE[(localStorage)]
    end
    UI --> LOGIC --> ANAJ
    LOGIC --> OFF
    LOGIC --> STORE
    ANAJ -->|online| GEM[Google Gemini 2.5 Flash]
    ANAJ -->|offline| OFF
    LOGIC -->|online| SB[(Supabase REST)]
```

**Design principles**
- **Offline-first** — every module (planner, scanner, sellers, schemes, vault, Anaj) works with **zero internet**.
- **Single file** — no build step, no framework, no bundler.
- **Progressive enhancement** — AI, cloud sync & vision are optional add-ons.

---

## 🧰 Tech Stack

| Layer | Technology |
|-------|------------|
| Markup / Styling | HTML5, CSS3 (design tokens, GPU keyframe animations) |
| Logic | Vanilla JavaScript (`'use strict'`, no framework) |
| Voice | Web Speech API — `SpeechRecognition` + `speechSynthesis` |
| AI (optional) | Google Gemini `gemini-2.5-flash` (REST via `fetch` + AbortController) |
| Cloud (optional) | Supabase (`@supabase/supabase-js` v2, REST) |
| Backend (optional) | Node.js `http` module — zero dependencies (`server.js`) |
| API | REST/JSON (`/api/*`) + `window.FasalAPI` client (`api.js`) |
| Mock Database | `db.json` (file-backed; read/written by the backend) |
| Storage | `localStorage` (offline-first) + Supabase `farmers` table + `db.json` |
| Fonts | Noto Sans Devanagari (Google Fonts) |

---

## 🚀 Getting Started (Run Locally)

**Option A — with the built-in backend (recommended, zero install):**

```bash
# 1. Clone
git clone https://github.com/Ayushkumar2212/PROMPT-WAR-QUAD-AI-.git
cd "PROMPT-WAR-QUAD-AI-"

# 2. Start the Node backend (serves app + REST API, no dependencies)
npm start          # or:  node server.js

# 3. Open
#    http://localhost:8080/
```

**Option B — static only (no Node):**

```bash
py -m http.server 8080        # Windows
#   or
python3 -m http.server 8080   # macOS / Linux
#  http://localhost:8080/
```

> Tip: open in **Chrome / Edge** for full voice support (microphone + speech). A hard refresh is `Ctrl + Shift + R`.
> The frontend works without the backend too — it is fully offline-first; the backend only adds the REST API.

---

## 🖥️ Backend & REST API

`server.js` is a **zero-dependency** Node.js HTTP server that serves the static app and exposes a JSON REST API backed by the mock database `db.json`.

```bash
npm start                 # runs: node server.js  (default port 8080)
PORT=8090 node server.js  # custom port
```

### Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Health check + farmer count |
| `GET` | `/api/meta` | App metadata |
| `GET` | `/api/districts` · `/api/blocks` | Districts & blocks |
| `GET` | `/api/crops` | Supported crops |
| `GET` | `/api/mrp` | Fertilizer MRP + black-market markups |
| `GET` | `/api/sellers` · `/api/schemes` · `/api/scan-presets` | Sellers, govt schemes, scanner presets |
| `POST` | `/api/plan` | Server-side seed/fertilizer plan + savings (mirrors the app's planner) |
| `POST` | `/api/scan/check` | Server-side price & authenticity check |
| `GET` | `/api/farmers` | List all farmers |
| `GET` | `/api/farmers/:id` | Get one farmer |
| `POST` / `PUT` | `/api/farmers` · `/api/farmers/:id` | Create / upsert a farmer (writes to `db.json`) |
| `DELETE` | `/api/farmers/:id` | Delete a farmer |

### Example

```bash
curl -X POST http://localhost:8080/api/plan \
  -H "Content-Type: application/json" \
  -d '{"district":"Patna","season":"Rabi","crop":"wheat","land":15,"unit":"Kattha"}'
# → {"kattha":15,"seeds":[...],"ferts":[...],"total":2474.04,"savings":409.26,"savingsPct":14}
```

### Frontend client (`api.js`)

`api.js` exposes `window.FasalAPI` — a tiny fetch/XHR wrapper (offline-safe, never throws on the UI path):

```js
await FasalAPI.health();                                   // { ok:true, farmers:0, ... }
await FasalAPI.plan({ district:'Patna', season:'Rabi', crop:'wheat', land:15, unit:'Kattha' });
await FasalAPI.saveFarmer({ userId:'FR-1024', mobile:'9876543210', name:'Ramesh' });
await FasalAPI.schemes();                                  // govt schemes list
```

---

## ☁️ Supabase Cloud Sync Setup

Open **⚙️ Settings** inside the app → **Supabase Cloud** section.

1. Create a project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run the setup script (also available via the **Copy SQL** button in Settings):

```sql
-- FASAL RAKSHAK · Supabase setup (run once in the SQL Editor)
create table if not exists public.farmers (
  user_id text primary key,
  mobile text, name text, age int,
  village text, block text, district text,
  land numeric, land_unit text, crop text,
  aadhaar text, abha text, dp text,
  lists jsonb default '[]'::jsonb,
  scans jsonb default '[]'::jsonb,
  vault jsonb default '[]'::jsonb,
  updated_at timestamptz default now()
);
alter table public.farmers enable row level security;
drop policy if exists "farmers anon read" on public.farmers;
drop policy if exists "farmers anon write" on public.farmers;
drop policy if exists "farmers anon update" on public.farmers;
create policy "farmers anon read" on public.farmers for select using (true);
create policy "farmers anon write" on public.farmers for insert with check (true);
create policy "farmers anon update" on public.farmers for update using (true) with check (true);
-- Note: permissive policies for demo/dev; add Supabase Auth and tighten before production.
```

3. Copy **Project URL** + **anon public key** from *Project Settings → API*.
4. Paste both in the app's Settings → **Connect** → "connected ✓".

> ⚠️ **Security:** the RLS policies above are permissive (for demo/dev). Before production, enable Supabase Auth and tighten row-level security. Sensitive docs (Aadhaar/ABHA) are stored locally and, if synced, in the cloud — treat accordingly.

---

## 🎙️ Anaj Voice Command Examples

Say (or type) any of these — in **any of the 6 languages**:

| You say | Anaj does |
|---------|-----------|
| "Plan seeds for 15 kattha wheat in Patna" | Opens the Planner, fills the form, calculates, speaks the full plan + savings |
| "Check urea MRP" | Opens the Scanner, verifies the urea packet price & authenticity |
| "Open my vault" | Navigates to the Digital Vault |
| "Show trusted sellers in Nalanda" | Opens Sellers for that district |
| "Tell me about PM-KISAN" | Explains the scheme in your language |
| "Change language to Bhojpuri" | Switches reply language instantly |
| "Open settings" / "Log out" | Performs the action autonomously |

**One-tap demo pills** (near the orb) → `15 Kattha Wheat Plan` · `Verify Urea MRP` · `Open My Vault`

---

## 📁 Project Structure

```
FASAL RAKHSHAK/
├── index.html     # Frontend — the entire app (UI + logic + styles + data)
├── api.js         # Frontend REST API client  → window.FasalAPI
├── server.js      # Backend — zero-dependency Node.js static server + REST API
├── db.json        # Mock database — districts, crops, MRP, sellers, schemes, farmers
├── package.json   # npm scripts  (npm start → node server.js)
├── .gitignore     # Ignore rules
└── README.md      # This documentation
```

---

## 🔐 Privacy & Security Notes

- **Offline-first:** your profile, vault docs, shopping lists and scans live in `localStorage` on your device.
- **Optional AI:** Gemini vision/voice is used only when you add an API key and are online.
- **Optional cloud:** Supabase sync is opt-in. Demo RLS policies are permissive — harden them for production.
- No trackers, no analytics, no third-party cookies.

---

## 🗺️ Roadmap

- [ ] Stage 02 — Production monitoring & advisories
- [ ] Stage 03 — Harvest, storage & market linkage
- [ ] Supabase Auth (real accounts) + strict RLS
- [ ] Multi-image packet scanning & dealer price ledger
- [ ] Voice-first onboarding for low-literacy users

---

## 🤝 Credits

Built with 💚 for Bihar's farmers — **PROMPT WAR · QUAD AI**.

- Repo: [Ayushkumar2212/PROMPT-WAR-QUAD-AI-](https://github.com/Ayushkumar2212/PROMPT-WAR-QUAD-AI-)

## 📄 License

MIT License — free to use, modify and distribute.
