# Nightmare Fu3l — Full Stack (Frontend + Backend)

This archive contains a complete local-ready project:
- **frontend/** (React + Tailwind + Framer Motion)
- **backend/** (Express + Stripe + SQLite + Nodemailer)

Quick start:
1. Open two terminals.
2. Backend:
   - cd backend
   - npm install
   - copy backend/.env.example -> backend/.env and fill keys
   - node server.js
3. Frontend:
   - cd frontend
   - npm install
   - copy frontend/.env (edit publishable key if needed)
   - npm start

Use Stripe CLI for webhook testing:
`stripe listen --forward-to localhost:4242/webhook`

Test checkout with card: 4242 4242 4242 4242
