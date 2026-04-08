# Exam Score Tracker AI

## The Problem
I built this because I personally had the problem of calculating final marks for each subject across multiple semesters when we have 5 CAs and occasional retakes. Every time a retake happened, I had to manually compare old and new scores, pick the best ones, and re-calculate semester performance in a notebook, which was slow and error-prone. This also affects many students in continuous-assessment systems where performance is spread across multiple internal tests and retake attempts.

## What It Does
The app lets you enter semester-wise subject data, including CA scores and optional retake scores. The backend computes best-of final marks by combining CA and retake attempts, then sends the structured score summary to AI for insights. The output is a clear semester summary with best-five subject marks, averages, improvement suggestions, and retake strategy recommendations.

## AI Integration
**API:** OpenRouter  
**Model:** `openai/gpt-4o-mini`  
**Location:** `backend/server.js` -> `generateSemesterInsights()` function  
**What the AI does:** It transforms computed semester/subject mark trends into actionable study guidance, weak-subject focus points, and retake advice.

## What I Intentionally Excluded
- **No authentication/accounts:** This tool is single-user and session-based for now; adding auth would increase build time and is not required to solve the core mark-calculation problem.
- **No database persistence:** I intentionally kept data in-memory via UI input because the key value is instant calculation + AI analysis, not long-term storage.
- **No PDF/report export:** I skipped export features to keep scope focused on correctness of best-of logic and fast feedback.

## Monthly Cost Calculation
Model: `openai/gpt-4o-mini`  
Input token rate: $0.15 per 1M tokens  
Output token rate: $0.60 per 1M tokens  
Average tokens per call: ~600 input + ~400 output  
Cost per call: (600/1,000,000 x $0.15) + (400/1,000,000 x $0.60) = $0.000090 + $0.000240 = $0.000330  
Expected calls per month: 300  
**Monthly total: 300 x $0.000330 = $0.099 (~$0.10/month)**

## Live Deployment
**Frontend:** Add your deployed frontend URL here (GitHub Pages / Netlify / Vercel)  
**Backend:** Add your deployed backend URL here (Render)

## Local Setup
### 1) Backend
```bash
cd backend
npm install
```
Create `backend/.env`:
```env
OPENROUTER_API_KEY=your-real-key
PORT=3000
```
Run backend:
```bash
npm start
```

### 2) Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```

If backend URL changes after deployment, update `BACKEND_URL` in `frontend/src/App.jsx`.

## Deployment Checklist
1. Deploy backend on Render (Root directory: `backend`, start: `node server.js`)
2. Add `OPENROUTER_API_KEY` in Render environment variables
3. Verify backend health route: `/health`
4. Deploy frontend (`frontend/`) on GitHub Pages/Netlify/Vercel
5. Update `BACKEND_URL` in `frontend/src/App.jsx` to deployed backend URL
6. Add live URLs in this README

## Pull Request Format (For Submission)
**PR title format:**  
`feat: Exam Score Tracker AI - best-of CA + retake semester tracking`

**PR description must include:**
- One specific sentence describing the personal problem solved
- Live frontend URL
- Live backend URL
- Confirmation that API key is only in backend `.env`

Use this template:
```md
## Problem
I built this because I personally had the problem of manually calculating best-of marks across 5 CAs and retakes for each subject and semester.

## Live URLs
- Frontend: <your-frontend-url>
- Backend: <your-backend-url>

## Security Check
- OPENROUTER_API_KEY is stored only in backend environment variables (.env / Render env), not in frontend files.
```
