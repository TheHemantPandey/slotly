<div align="center">

<img src="public/icon.svg" alt="Slotly Logo" width="64" height="64" />

# Slotly

### AI-Assisted Appointment Scheduling & Client Intake Platform

> **"Your time, intentionally spent."**

[![Next.js](https://img.shields.io/badge/Next.js-16.4-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?style=flat-square&logo=prisma)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?style=flat-square&logo=postgresql)](https://neon.tech/)
[![Redis](https://img.shields.io/badge/Redis-Rate%20Limiting-DC382D?style=flat-square&logo=redis)](https://redis.io/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker)](https://www.docker.com/)

**[Live Demo](https://slotly.hemantpandey.in)** · **[Mirror Deployment](https://slotly.vercel.app)** · **[Portfolio](https://hemantpandey.in)**

</div>

---

## Overview

**Slotly** is a production-grade, full-stack appointment scheduling and client intake application built for consulting practices and freelance engineering services. Instead of exposing generic calendar links, it combines **real-time availability computation**, an **AI scheduling concierge (Google Gemini)**, **concurrency-safe PostgreSQL booking transactions**, and **cryptographically verified confirmations**.

<!--
  📸 HOW TO ADD SCREENSHOTS ON GITHUB:
  1. Open this README.md on GitHub and click the Edit (pencil) icon.
  2. Drag & drop your screenshot image directly below each comment below — GitHub will auto-upload it and generate the markdown link.
  3. Delete these HTML comments after uploading.
-->

### Product Screenshots

> **Landing Page & Service Showcase**
<!-- 📸 UPLOAD SCREENSHOT 1 HERE: Capture the Home / Landing page (https://slotly.hemantpandey.in) -->

> **AI Scheduling Concierge & Signed Booking Proposal**
<!-- 📸 UPLOAD SCREENSHOT 2 HERE: Capture /assistant showing a conversation + staged Booking Proposal card -->

> **Interactive Booking Wizard & Self-Service Portal**
<!-- 📸 UPLOAD SCREENSHOT 3 HERE: Capture /book or /my-booking/[token] -->

> **Admin Dashboard**
<!-- 📸 UPLOAD SCREENSHOT 4 HERE: Capture /admin showing appointment stats and schedule management -->

---

## Key Engineering Highlights

- **Decoupled AI-to-Database Confirmation:** The Gemini AI Concierge checks live calendar availability and stages an **HMAC-SHA256 signed `BookingProposal`** (15-minute expiry). Final confirmation (`POST /api/assistant/confirm`) executes deterministically against PostgreSQL without calling the LLM—so bookings still succeed even if AI quotas are exhausted.
- **Zero Double-Bookings (Concurrency & Idempotency):** All appointment writes acquire transaction-scoped PostgreSQL advisory locks (`pg_advisory_xact_lock`) keyed to the service ID. Overlapping bookings fail cleanly with HTTP `409 Conflict`, and retried confirmations are idempotent via `cancellationTokenHash`.
- **Zero Plaintext Customer Tokens:** Self-service management links (`/my-booking/[token]`) use 256-bit random tokens. Only the **SHA-256 hash** is stored in PostgreSQL; tokens are sent via the `x-booking-token` header, and pages enforce `no-referrer` to prevent credential leakage.
- **Hybrid Distributed Rate Limiting:** Uses **Redis (`ioredis`)** atomic sliding-window counters across serverless/container instances, with automatic fallback to an in-memory store when `REDIS_URL` is not configured.
- **Hardened Admin Auth & Security:** Salted **PBKDF2-SHA512** admin passwords, HMAC-signed session cookies, Zod request validation, CSRF origin checks, and strict HTTP security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`).
- **Automated Transactional Emails & Telemetry:** Gmail SMTP (`nodemailer` on port `465` SSL) for booking confirmations, cancellations, quote inquiries, and runtime error-report alerts.

---

## How It Works

```mermaid
sequenceDiagram
    actor Client
    participant UI as Next.js App / AI Concierge
    participant Gemini as Google Gemini API
    participant API as Confirmation & Booking API
    participant DB as PostgreSQL (Prisma + Advisory Lock)
    participant Redis as Redis Rate Limiter

    Client->>UI: Ask for slots or pick service + time
    UI->>Redis: Check sliding-window rate limit
    UI->>Gemini: Natural language intent + tool calls
    Gemini->>DB: check_availability(serviceId, date)
    Gemini-->>UI: Staged BookingProposal (HMAC-SHA256, 15m TTL)
    Client->>API: Explicit confirm (POST /api/assistant/confirm)
    API->>API: Verify HMAC signature & expiry
    API->>DB: BEGIN + pg_advisory_xact_lock(serviceId)
    DB-->>API: Persist Appointment + SHA-256 token hash
    API-->>Client: Booking Reference + Private Management URL
```

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 16.4 (App Router, Turbopack, Cache Components, Partial Prefetching) |
| **Frontend** | React 19, TypeScript 5, Tailwind CSS 4, Motion (`motion` v14), Lucide Icons |
| **Database & ORM** | PostgreSQL (Neon Serverless + `@prisma/adapter-neon`), Prisma ORM 6 |
| **AI Concierge** | Google Gen AI SDK (`@google/genai`) — `gemini-3.8-flash` |
| **Rate Limiting** | Redis (`ioredis`) with in-memory sliding-window fallback |
| **Email** | Nodemailer (Gmail SMTP over SSL/TLS) |
| **Validation & Auth** | Zod 3, Node `crypto` (PBKDF2-SHA512, HMAC-SHA256, SHA-256) |
| **Testing** | Vitest 4 (Unit & Integration) + Security, Assistant & Concurrency suites |
| **Deployment** | Vercel (Serverless) & Docker / Docker Compose (`app`, `postgres`, `redis`) |

---

## Application Routes & API Overview

### Pages
- `/` — Editorial landing page, interactive product showcase, and service highlights
- `/services` & `/services/[slug]` — 8 consulting service tracks with deliverables, pricing, and quote inquiry form
- `/book` & `/book/[id]` — Multi-step interactive booking wizard with `.ics` calendar export
- `/assistant` — Conversational AI scheduling concierge
- `/appointments` & `/my-booking/[token]` — Customer self-service booking lookup and cancellation
- `/admin` — Protected admin dashboard for managing appointments and stats
- `/about` — Engineering architecture and developer profile

### API Endpoints
- **Booking & Availability:** `GET /api/services`, `GET /api/availability`, `POST /api/appointments`, `POST /api/appointments/cancel`
- **AI Concierge:** `POST /api/assistant`, `POST /api/assistant/confirm`
- **Customer Portal:** `GET /api/customer/booking`, `POST /api/customer/cancel`
- **Admin:** `POST /api/admin/auth/login`, `POST /api/admin/auth/logout`, `GET /api/admin/auth/me`, `GET /api/admin/appointments`, `POST /api/admin/appointments/[id]/cancel`, `GET /api/admin/stats`
- **Inquiries & Telemetry:** `POST /api/quotes`, `POST /api/telemetry/error-report`

---

## Local Development Setup

### 1. Prerequisites
- **Node.js** `>= 18` (tested on v20 and v22)
- **npm** `>= 9`
- **PostgreSQL** (Neon Serverless or local via Docker)

### 2. Clone & Install
```bash
git clone https://github.com/TheHemantPandey/slotly.git
cd slotly
npm install
```

### 3. Configure Environment Variables
```bash
cp .env.example .env
```

Generate your admin credentials and session secret:
```bash
npm run admin:hash
```
This prompts for your admin email and password (masked) and outputs `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, and `ADMIN_SESSION_SECRET`.

Update `.env` with:
- `DATABASE_URL` & `DIRECT_URL` (from [Neon Console](https://console.neon.tech) or local Postgres)
- `GEMINI_API_KEY` (from [Google AI Studio](https://aistudio.google.com/))
- *(Optional)* `REDIS_URL` for distributed rate limiting (falls back to in-memory if omitted)
- *(Optional)* `GMAIL_USER` & `GMAIL_APP_PASSWORD` for transactional email notifications

### 4. Initialize Database & Run
```bash
# Push Prisma schema to PostgreSQL
npm run db:push

# Seed services and default availability rules
npm run db:seed

# Start development server
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

---

## Docker Compose Setup

Run the full stack (**Next.js app + PostgreSQL 16 + Redis 7**) locally with one command:

```bash
# 1. Start PostgreSQL, Redis, and the Next.js production container
docker compose up -d --build

# 2. Run database migrations (on-demand profile)
docker compose --profile tools run --rm migrate
```

Database and Redis ports are bound strictly to `127.0.0.1` in `docker-compose.yml`.

---

## Testing & Verification

```bash
# Run Vitest unit & integration test suites
npm test
npm run test:unit
npm run test:integration

# Run specialized end-to-end verification suites
npm run test:assistant    # AI concierge & booking confirmation flow
npm run test:security     # Auth, token hashing, CSRF & header checks
npm run test:concurrency  # Advisory lock & double-booking race-condition tests

# Lint & production build
npm run lint
npm run build
```

---

## Author

**Hemant Pandey** — Full-Stack Engineer  
- Portfolio: [hemantpandey.in](https://hemantpandey.in)
- Live App: [slotly.hemantpandey.in](https://slotly.hemantpandey.in)
- GitHub: [@TheHemantPandey](https://github.com/TheHemantPandey)

## License

MIT License. Copyright © 2026 Hemant Pandey. All rights reserved.
