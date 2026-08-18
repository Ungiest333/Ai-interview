# AI Interview App

This project contains:
- Frontend: Vite + React app in `ai-interview-app/`
- Backend: Express + MongoDB API in `backend/`

## Backend deployment on Render

1. Create a new Web Service in Render.
2. Connect this repository.
3. Set the Root Directory to `backend`.
4. Use the following start command:
   ```bash
   npm install && npm start
   ```
5. Add the following environment variables in Render:
   - `PORT`
   - `MONGODB_URI`
   - `JWT_SECRET`
   - `GEMINI_API_KEY`
   - `FRONTEND_URL`

## Local development

Backend:
```bash
cd backend
npm install
npm run dev
```

Frontend:
```bash
cd ai-interview-app
npm install
npm run dev
```

## Health check

The backend exposes:
```bash
GET /health
```

The frontend expects the backend at `/api/*` routes.
