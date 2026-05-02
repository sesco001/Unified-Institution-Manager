# InstitutionPro ERP Platform

## Overview

Multi-institution ERP platform built as a pnpm monorepo. Supports schools, hospitals, and other organisations from a single web interface.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js**: 24
- **TypeScript**: 5.9
- **API framework**: Express 5 (artifact: `artifacts/api-server`)
- **Frontend**: React + Vite + shadcn/ui (artifact: `artifacts/epr-platform`)
- **Database**: PostgreSQL + Drizzle ORM (lib: `lib/db`)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval — OpenAPI spec → React Query hooks + Zod schemas
- **Auth**: Session-based (express-session + SHA256 password hashing)
- **Theme**: Navy/teal dark login, light sidebar layout

## Default Credentials

- **Username**: `admin`
- **Password**: `admin123`
- **Role**: `super_admin`

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/scripts run seed` — reseed admin user + sample institutions

## Architecture

```
artifacts/
  api-server/         Express 5 API on port 8080, proxied via /api
  epr-platform/       React+Vite frontend on port 25139, proxied via /
lib/
  db/                 Drizzle ORM schemas + migrations
  api-spec/           OpenAPI spec (openapi.yaml)
  api-zod/            Generated Zod schemas
  api-client-react/   Generated React Query hooks
scripts/
  src/seed.ts         DB seed (admin user + sample data)
```

## Database Schema (15 tables)

- `users`, `institutions`, `activity_log`
- School: `school_classes`, `subjects`, `students`, `attendance`, `exams`, `marks`, `report_cards`, `announcements`
- Hospital: `patients`, `doctors`, `appointments`, `medical_records`

## API Routes

| Group | Base Path |
|-------|-----------|
| Auth | `/api/auth` — login, logout, /me |
| Institutions | `/api/institutions` |
| Users | `/api/users` |
| School | `/api/school/:institutionId/*` — classes, subjects, students, attendance, exams, marks, report-cards, announcements |
| Hospital | `/api/hospital/:institutionId/*` — patients, doctors, appointments, medical-records |
| Dashboard | `/api/dashboard` — overview, activity |

## Frontend Pages

- `/` — Login
- `/portal` — Student/Parent portal (public, access by admission number)
- `/dashboard` — Stats overview + recent activity
- `/institutions` — Manage institutions
- `/institutions/:id` — Institution detail (school or hospital modules)
- `/users` — Platform user management
- **School modules**: students, classes, subjects, attendance, exams, marks, report-cards, announcements
- **Hospital modules**: patients, doctors, appointments, medical-records

## RBAC (Role-Based Access Control)

Session stores `userId`, `role`, and `institutionId`.

| Role | Access |
|------|--------|
| `super_admin` | Full system access — all institutions, dashboard, user management |
| `admin` | Their institution only — all modules, user management within institution |
| `teacher` | Their school only — subjects (only theirs), attendance (their class), marks, exams (read), students (can enrol) |
| `doctor/nurse/receptionist` | Their hospital only — patients, doctors, appointments, records |
| `student/parent` | Portal only — access by admission number |

### Backend middleware (`artifacts/api-server/src/lib/auth-middleware.ts`)
- `requireAuth` — 401 if no session
- `requireInstitutionAccess` — 403 if user's `institutionId` ≠ route's `:institutionId` (super_admin bypasses)
- `requireRoles([...])` / `requireAdminOrAbove` / `requireTeacherOrAbove`

All `/schools/:institutionId/*` and `/hospitals/:institutionId/*` routes protected.

### Route-level restrictions
- `POST /classes`, `POST /subjects`, `POST /exams`, `POST /report-cards/generate` → admin/super_admin only
- `GET /subjects` → teachers see only their own subjects (filtered by `teacherId = userId`)
- `POST /students` → teacher/admin/super_admin (class teachers can enrol)

### Frontend role routing
- `super_admin` → `/dashboard` after login
- `admin/teacher/doctor/nurse` → `/institutions/:institutionId` after login  
- `student/parent` → `/portal` after login
- Teachers see "Teacher View" badge and only non-admin modules (no Classes management)
- Layout navigation is role-specific (dynamic nav items per role)
- Admin-only pages (`/dashboard`, `/institutions`, `/users`) redirect non-admins to their home route

## Features

- Multi-institution, multi-type (school/hospital/other)
- Comprehensive RBAC with institution-scoped access and role-based restrictions
- Attendance register with per-student status (present/absent/late/excused)
- Exam marks upload by subject; auto-calculated mean, grade, position
- Report cards accessible via student/parent portal (admission number)
- Hospital: patient registry, doctor roster, appointment booking, medical records
- Announcements with audience targeting (all/teachers/students/parents)
- Activity log on all write operations

## Password Hashing

SHA256 with salt: `sha256(password + "epr_salt_2024")`

## Sample Data (seeded)

- Institution: Greenfield Academy (GFA001) — school
- Institution: Kenya Medical Hospital (KMH001) — hospital
