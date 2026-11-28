# CareerPilot AI — Production MERN Platform

Full-stack **MERN** (MongoDB, Express, React, Node.js) career platform with AI Resume & ATS Auditing, Resume-vs-JD Keyword Matching, Multi-Version Resume Storage in MongoDB GridFS, Drag-and-Drop Kanban Job CRM, Interview Hub with 48h Reminders, Context-Aware AI Copilot, Career Analytics, and an Admin Moderation Console.

## Local Development

### 1. Backend
```powershell
cd backend
copy .env.example .env   # Fill in MONGO_URI, JWT_SECRET, and optional GEMINI_API_KEY / OPENAI_API_KEY
npm install
npm run seed:demo        # Seeds Admin, Demo User, Demo Resume (GridFS + PDF), 5 Jobs, 3 Interviews
npm run dev
```

### 2. Frontend
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

## Production Deployment

1. **Database:** MongoDB Atlas (`M0` or higher). Resume binaries are stored permanently in **MongoDB GridFS (`resumeFiles` bucket)** — safe across stateless cloud restarts.
2. **Backend (Render / Docker):**
   - Deploy `backend/` using `render.yaml` or `backend/Dockerfile`.
   - Set `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL=https://your-frontend.vercel.app`, and optional `GEMINI_API_KEY` / `OPENAI_API_KEY`.
3. **Frontend (Vercel / Render Static):**
   - Deploy `frontend/` (SPA rewrite included in `frontend/vercel.json`).
   - Set `VITE_API_URL=https://your-backend.onrender.com/api`.
