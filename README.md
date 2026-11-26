# ICSE BANK — Class 10 · 2027

A responsive educational website for ICSE Class 10 (Physics, Chemistry, Mathematics) with a **Vercel serverless** backend.

## 🚀 Live on Vercel
Deployed at: **https://icse-bank.vercel.app**

## Project Structure
```
/
├── public/          ← Static frontend (HTML, CSS, JS)
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── api/             ← Vercel Serverless Functions (Node.js)
│   ├── health.js
│   ├── study-plan.js
│   └── sample-grade.js
└── vercel.json      ← Vercel configuration
```

## Features
- 📚 Study Library — Physics, Chemistry, Mathematics chapter maps
- 📅 Personal Study Planner — exam date, syllabus remaining, hours/day → weighted weekly schedule
- ✅ Sample MCQ test with instant feedback
- 👤 Local-only profile preview (nothing transmitted)
- 📱 Fully responsive (mobile, tablet, desktop)

## API Endpoints
| Method | Path | Description |
|--------|------|-------------|
| GET  | `/api/health`        | Health check |
| POST | `/api/study-plan`    | Generate personalised study plan |
| POST | `/api/sample-grade`  | Grade sample MCQ answer |

### Study Plan request body
```json
{
  "examDate": "2027-02-20",
  "physicsRemaining": 60,
  "chemistryRemaining": 50,
  "mathematicsRemaining": 70,
  "hoursPerDay": 3,
  "studyDays": 6
}
```

## Deploy your own
1. Fork this repo
2. Connect it to [vercel.com](https://vercel.com)
3. It deploys automatically — no build step needed

## Limitations
This is a prototype. No database, no authentication, no email delivery, no production leaderboard. Profile is stored in browser `localStorage` only. Do not enter sensitive personal information.
