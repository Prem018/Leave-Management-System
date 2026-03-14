# Workspace

## Overview

Employee Leave Management System — a full-stack web app for managing employee leave requests, approvals, balances, and a team calendar.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5 with express-session for auth
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Frontend**: React + Vite, TanStack Query, Wouter routing, shadcn/ui, Framer Motion
- **Auth**: Session-based (express-session + bcryptjs)

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/          # Express API server
│   └── leave-management/    # React + Vite frontend (served at /)
├── lib/
│   ├── api-spec/            # OpenAPI spec + Orval codegen config
│   ├── api-client-react/    # Generated React Query hooks
│   ├── api-zod/             # Generated Zod schemas from OpenAPI
│   └── db/                  # Drizzle ORM schema + DB connection
├── scripts/
│   └── src/seed.ts          # Database seeder (demo data)
```

## Features

1. **Authentication** — Session-based login with employee/manager roles
2. **Leave Request Submission** — Form with type, date range, reason and validation
3. **Manager Approval Workflow** — Approve/reject with optional comments
4. **Leave Balances** — Track vacation, sick, personal, emergency days per user
5. **Leave Calendar** — Visual calendar of approved team leaves

## Demo Accounts

- Manager: `manager@company.com` / `password123`
- Employee 1: `alice@company.com` / `password123`
- Employee 2: `bob@company.com` / `password123`
- Employee 3: `carol@company.com` / `password123`

## Database Schema

- `users` — employees and managers with password hash, role, department
- `leave_requests` — leave requests with type, dates, status, manager comments
- `leave_balances` — per-user per-type leave allocation and usage tracking

## API Routes

- `POST /api/auth/login` — login
- `POST /api/auth/logout` — logout
- `GET /api/auth/me` — current user
- `GET /api/users` — list all users (managers)
- `GET/POST /api/leaves` — list/create leave requests
- `GET/PATCH/DELETE /api/leaves/:id` — get/update/delete leave request
- `GET /api/balances` — get leave balances
- `PUT /api/balances/:userId` — update balances (managers)

## Seeding

```bash
pnpm --filter @workspace/scripts run seed
```
