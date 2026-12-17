# SkillSwap — Full-Stack Real-Time Setup & Deployment Guide

SkillSwap is a complete full-stack peer-to-peer skill exchange platform built with:
- **Frontend**: React 19, TypeScript, Tailwind CSS, Lucide Icons
- **Backend**: Node.js, Express, WebSockets (`ws`)
- **Database**: SQLite (`better-sqlite3`, schema in `schema.sql`, auto-created as `skillswap.db`)
- **Real-Time Calling**: Native WebRTC Audio & Video calling over authenticated WebSocket signaling

---

## Step 1: Open in VS Code & Install Packages
1. Extract `skillswap-fullstack-sqlite.zip` and open the folder in **Visual Studio Code**.
2. Open the VS Code terminal (`Ctrl + \``) and run:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

## Step 2: Run the Full-Stack Website Locally
Start the backend + frontend + WebSocket server on port `3000`:
```bash
npm run dev
```
Open **http://localhost:3000** in your browser.

### Inspecting SQLite in VS Code
When `npm run dev` runs for the first time, it automatically executes `schema.sql`, creates `skillswap.db`, and seeds initial community profiles.
1. In the VS Code Explorer sidebar, click `skillswap.db`.
2. Right-click `skillswap.db` -> **Open Database** (using your installed SQLite VS Code extension).
3. You can inspect all 13 tables (`users`, `skills`, `sessions`, `messages`, `reviews`, `credit_transactions`, `learning_goals`, `learning_resources`, `notifications`, `user_reports`, `blocked_users`, `support_tickets`, `call_logs`).

## Step 3: Test Real-Time Connections Locally
1. Open Chrome and sign in as **Ali Raza** (`ali.raza@skillswap.pk` / `SkillSwap@2026`).
2. Open an Incognito window (or another browser) and sign in as **Sara Khan** (`sara.khan@skillswap.pk` / `SkillSwap@2026`).
3. Open **Messages** on both windows:
   - Messages appear instantly in real time without refreshing.
   - Typing indicators show live when the partner types.
   - Session requests, acceptances, cancellations, credit updates, and notifications push live.
   - Click **Audio** or **Video** to test real-time peer-to-peer WebRTC calling.

## Step 4: Admin Setup
- Leave `ADMIN_PASSCODE` empty in `.env` and use the **Claim Admin** panel on the Sign In page to set your administrator password on first run, **or**
- Set `ADMIN_EMAIL` and `ADMIN_PASSCODE` in `.env` before starting the server.

## Step 5: Deploying Live (Render, Railway, Fly.io, or VPS)
WebRTC calling (`getUserMedia`) and secure WebSockets (`wss://`) require **HTTPS** when deployed live.
1. Push this project folder to GitHub or upload it to your hosting provider (Render / Railway / Fly.io / VPS with Nginx).
2. Set environment variables:
   - `NODE_ENV=production`
   - `PORT=3000`
   - `SQLITE_PATH=/data/skillswap.db` (attach a persistent disk/volume at `/data` so your SQLite file persists across deploys)
   - `ADMIN_EMAIL=admin@skillswap.pk`
   - `ADMIN_PASSCODE=<your-strong-admin-passcode>`
3. Build command:
   ```bash
   npm install && npm run build
   ```
4. Start command:
   ```bash
   npm start
   ```
5. (Optional for strict corporate/mobile NATs) Configure a TURN server (such as `coturn`) and set `TURN_URL`, `TURN_USERNAME`, and `TURN_CREDENTIAL`.
