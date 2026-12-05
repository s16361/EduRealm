# EduRealm

EduRealm is an AI-powered learning workspace built with React, TypeScript and Vite for Vercel.

## Development
- `npm install`
- `npm run dev`

## Deploy
Import this repository into Vercel. The project uses Vite and builds with `npm run build`.

## AI tutor
Add `OPENROUTER_API_KEY` as a server-side Vercel environment variable to enable `/api/tutor`. Never expose provider keys in client-side code.

## Current implementation notes
The initial dashboard, task checklist, grade selector and challenge creation work locally in the browser. Cross-device accounts, database-backed progress, friend messaging and realtime sync still need a database/auth provider connection before they can be called production-ready.
