# HealthTwin — AI Patient Voice Agent

A real-time voice + text AI health agent built with **Next.js 14** and **Gemini 2.5 Flash Native Audio** (`models/gemini-2.5-flash-native-audio-latest`). It uses function calling to intelligently extract relevant patient data from a structured JSON file and answers health questions via voice or text.

---

## ✨ Features

- 🎙️ **Real-time Voice** — Gemini Live WebSocket streaming with PCM audio
- ⚡ **Auto Barge-in** — Interrupt the AI mid-response by speaking
- 💬 **Text Mode** — Full text chat using Gemini REST API
- 🔧 **Function Calling** — 10 typed tools to extract specific patient data
- 📂 **JSON Hot-swap** — Drop any compatible patient JSON file to switch patients
- 🏥 **Patient Dashboard** — Live health metrics sidebar
- 🎨 **Dark UI** — Clean, clinical design with glass morphism

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- A **Gemini API key** from [Google AI Studio](https://aistudio.google.com/app/apikey)
  - Must have access to `gemini-2.5-flash-native-audio-latest` for voice
  - `gemini-2.0-flash` is used for text-only mode

### Installation

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### Configuration

1. Copy `.env.local.example` to `.env.local`.
2. Set `NEXT_PUBLIC_GEMINI_API_KEY` in `.env.local`.
3. Upload a **patient JSON file** in settings (drag & drop or browse).
   - Use `public/data/user-persona_example.json` to try with Rohan Mehta
4. Choose **Voice** or **Text** mode.
5. Start asking questions!

---

## 🗣️ Sample Questions

- "Give me my 7-day glucose report"
- "Why is my HbA1c still 7.4% even though my glucose trend is improving?"
- "Why do I feel fatigued after lunch?"
- "What foods are causing my glucose spikes?"
- "How is my blood pressure trending?"
- "What medications am I on and am I taking them correctly?"
- "Give me a full health summary"
- "How much weight have I lost?"
- "What were my recent lab results?"

---

## 🏗️ Architecture

```
src/
├── app/
│   ├── page.tsx          # Main page & state orchestration
│   ├── layout.tsx        # Root layout with fonts
│   └── globals.css       # Tailwind + custom animations
├── components/
│   ├── VoiceOrb.tsx      # Animated voice button
│   ├── ChatPanel.tsx     # Message thread + text input
│   ├── PatientCard.tsx   # Patient metrics sidebar
│   └── SettingsDrawer.tsx # API key + file upload
└── lib/
    ├── patientTools.ts   # 10 function tool definitions + executor
    ├── useGeminiLive.ts  # WebSocket hook for voice streaming
    └── geminiTextChat.ts # REST API text chat with function calling
```

### Function Tools

| Tool | Description |
|------|-------------|
| `get_glucose_report` | CGM + glucometer data, TIR, spikes, trends |
| `get_nutrition_data` | Meals, macros, glycemic load, flagged foods |
| `get_activity_data` | Steps, workouts, sleep, weekly summary |
| `get_medication_data` | Active meds, schedules, adherence |
| `get_symptoms_data` | Logged symptoms, severity, frequency |
| `get_vitals_data` | Blood pressure, face scan, stress levels |
| `get_lab_reports` | HbA1c, liver, kidney, lipid panels |
| `get_health_summary` | Overall signals, concerns, wins, flags |
| `get_patient_profile` | Demographics, diagnoses, care team |
| `get_weight_body_composition` | Weight, BMI, body fat trends |

---

## 📋 Patient JSON Format

The app works with the `user-persona` schema (v1.0.0). See:
- `public/data/user-persona_template.json` — Schema reference
- `public/data/user-persona_example.json` — Example: Rohan Mehta

Only one patient at a time. Upload a new JSON to switch patients.

---

## 🔊 Voice Technical Details

- **Model**: `models/gemini-2.5-flash-native-audio-latest`
- **Connection**: WebSocket (`wss://generativelanguage.googleapis.com/ws/...`)
- **Input format**: PCM audio at 16kHz, streamed via AudioWorklet
- **Output format**: PCM audio at 24kHz, played via Web Audio API
- **Barge-in**: Detected server-side via `serverContent.interrupted`
- **Latency**: Minimal — audio is streamed and queued for immediate playback

---

## ⚠️ Notes

- The Gemini Live API requires a valid API key with Live API access
- Microphone permission is required for voice mode
- HTTPS is required in production (for mic access)
- Patient JSON data never leaves your browser except as function call results sent to Gemini
