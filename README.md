<div align="center">

# Messhall

### Campus Dining & Mess Management System

A centralized platform that connects students, mess staff, and administrators to run campus dining digitally.

[![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white)](https://neon.tech/)
[![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?logo=vercel&logoColor=white)](https://messhall-next.vercel.app/)
[![pnpm](https://img.shields.io/badge/pnpm-package_manager-F69220?logo=pnpm&logoColor=white)](https://pnpm.io/)

[**Live Application**](https://messhall-next.vercel.app/) &nbsp;•&nbsp; [**GitHub Repository**](https://github.com/revanth526/Messhall-Next)

</div>

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Authentication and Security](#authentication-and-security)
- [Database Design](#database-design)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Available Commands](#available-commands)
- [Production Deployment](#production-deployment)
- [Future Enhancements](#future-enhancements)

---

## Overview

**Messhall** is a full-stack campus dining and hostel mess management platform. It replaces fragmented manual processes with one digital workflow shared by three roles:

| Role | Purpose |
| --- | --- |
| **Students** | Opt in to or skip meals, present a meal pass, view bills and rebates, submit feedback |
| **Mess Staff** | Verify meals at the counter, track attendance, log kitchen preparation and food wastage |
| **Administrators** | Publish menus, manage approved students, review attendance, billing, and wastage analytics |

The platform digitizes menu management, meal participation, attendance verification, billing, feedback, and kitchen operations, with the aim of improving record accuracy, billing transparency, and food-waste reduction.

---

## Features

### Student Portal

- Authentication with roll number and password
- QR / pass-code based meal pass
- Daily meal opt-in and skip
- Meal rebate tracking for skipped meals
- Monthly billing and transaction ledger
- Meal participation history
- Feedback submission for individual meals
- Published menus and meal schedules

### Staff Portal

- Staff authentication
- Meal verification by pass code or student roll number
- Duplicate check-in prevention
- Student meal attendance tracking
- Kitchen preparation logging
- Food wastage recording

### Admin Portal

- Menu creation, editing, and publishing
- Approved student management (registration whitelist)
- Meal attendance and participation monitoring
- Student billing and ledger records
- Kitchen and food wastage analytics
- Dining operations dashboard

### Public Dining Board

Available without authentication:

- Published breakfast, lunch, and dinner menus
- Meal serving windows
- Calorie information
- Meal rebate information

---

## Technology Stack

Messhall is a **single full-stack Next.js application** built on React. There is no separate React frontend and Express backend: the user interface and the API both live in one Next.js project and deploy together.

| Layer | Technology | Purpose |
| --- | --- | --- |
| Framework | Next.js 15 (App Router) | Full-stack React framework: pages, routing, and API routes |
| UI | React 19 | Component-based user interface |
| Language | TypeScript | Type safety across frontend and backend |
| Styling | Tailwind CSS v4 | Utility-first, responsive styling |
| Backend | Next.js API Routes | Server-side endpoints and business logic |
| Database | PostgreSQL | Relational data storage |
| ORM | Prisma | Typed database access, schema, and migrations |
| Database Hosting | Neon | Managed cloud PostgreSQL |
| Hosting | Vercel | Application hosting and deployment |
| Authentication | jose | JWT signing and verification |
| Password Hashing | bcryptjs | Secure password hashing |
| Validation | Zod | Request input validation |
| UI Utilities | lucide-react, qrcode.react | Icons and QR code rendering |
| Package Manager | pnpm | Dependency management |
| Version Control | Git and GitHub | Source control |

---

## System Architecture

### Application Architecture

```mermaid
graph TD
    U["Users: Students, Staff, Administrators"] --> N["Next.js 15 Application hosted on Vercel"]
    N --> R["React Frontend"]
    R --> A["Next.js API Routes"]
    A --> L["Authentication, Validation and Business Logic"]
    L --> P["Prisma ORM"]
    P --> D["PostgreSQL Database"]
    D --> H["Neon Cloud Hosting"]
```

### Deployment Flow

```mermaid
graph LR
    Dev["Developer"] --> GH["GitHub Repository"]
    GH --> V["Vercel Build and Deployment"]
    V --> App["Live Application"]
    App --> DB["Neon PostgreSQL"]
```

### Platform Responsibilities

| Component | Responsibility |
| --- | --- |
| **Vercel** | Builds and hosts the full Next.js application, including the React frontend and API routes |
| **Neon** | Hosts the managed PostgreSQL database; provides pooled (runtime) and direct (migration) connection strings |
| **PostgreSQL** | Stores users, menus, participation, billing, feedback, and kitchen records |
| **Prisma** | Connects the backend to PostgreSQL, defines the schema, and manages migrations |
| **GitHub** | Stores the source code and triggers Vercel deployments through the configured integration |

---

## Authentication and Security

- **Student login** uses roll number and password.
- **Admin and Staff login** use email and password.
- **Password hashing** is performed with `bcryptjs`; plain-text passwords are never stored.
- **Sessions** are JWTs signed and verified with `jose`, delivered in **HTTP-only cookies**.
- **Role-based access control** separates Student, Staff, and Admin functionality, and protected routes enforce it.
- **Approved student registration**: a student can register only if they exist in the approved student list maintained by administrators.
- **Input validation** is handled with Zod.
- **Duplicate check-ins** are prevented during meal verification.
- **Secrets** such as `JWT_SECRET` and database URLs are supplied through environment variables and are never committed.

---

## Database Design

The schema is defined in `prisma/schema.prisma` and evolved through Prisma migrations.

| Model | Responsibility |
| --- | --- |
| `User` | Student, Staff, and Admin accounts |
| `MenuSlot` | Scheduled and published meal menus |
| `MealParticipation` | Student meal opt-in, skip, and attendance |
| `LedgerEntry` | Billing charges and rebate transactions |
| `FeedbackEntry` | Student feedback on meals |
| `KitchenPrepLog` | Kitchen preparation and food wastage records |
| `ApprovedStudent` | Registration eligibility list |

---

## Project Structure

```text
Messhall-Next/
├── prisma/
│   ├── migrations/            # Prisma migration history
│   ├── schema.prisma          # Database schema
│   ├── seed.ts                # Local development seed data
│   ├── provision-accounts.ts  # Admin and Staff account provisioning
│   └── provision-students.ts  # Approved student provisioning
├── src/
│   ├── app/
│   │   ├── api/               # Backend route handlers
│   │   │   ├── admin/
│   │   │   ├── auth/
│   │   │   ├── staff/
│   │   │   └── student/
│   │   ├── admin/             # Admin portal pages
│   │   ├── staff/             # Staff portal pages
│   │   ├── student/           # Student portal pages
│   │   ├── login/
│   │   ├── register/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx           # Public landing / dining board
│   ├── components/            # Reusable React components
│   ├── lib/                   # Shared utilities (auth, database client, helpers)
│   └── middleware.ts          # Route protection
├── .env.example
├── .gitignore
├── next.config.ts
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── postcss.config.mjs
└── tsconfig.json
```

| Path | Responsibility |
| --- | --- |
| `prisma/` | Schema, migrations, and database provisioning scripts |
| `src/app/` | App Router pages and layouts for each role |
| `src/app/api/` | API routes grouped by role: `admin`, `auth`, `staff`, `student` |
| `src/components/` | Shared UI components |
| `src/lib/` | Shared server and client utilities |
| `src/middleware.ts` | Request-level route protection |
| `next.config.ts`, `postcss.config.mjs`, `tsconfig.json` | Framework, Tailwind/PostCSS, and TypeScript configuration |

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (LTS recommended)
- [pnpm](https://pnpm.io/installation)
- [PostgreSQL](https://www.postgresql.org/download/) (local instance, or a Neon development database)
- [Git](https://git-scm.com/)

### 1. Clone the repository

```bash
git clone https://github.com/revanth526/Messhall-Next.git
cd Messhall-Next
```

### 2. Install dependencies

```bash
pnpm install
```

### 3. Configure environment variables

Copy the example file and edit it.

**PowerShell**

```powershell
Copy-Item .env.example .env
```

**macOS / Linux**

```bash
cp .env.example .env
```

Example `.env` (placeholders only):

```env
DATABASE_URL="your_database_connection_string"
JWT_SECRET="your_secure_random_secret"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

For a local PostgreSQL instance the connection string takes the form `postgresql://USER:PASSWORD@localhost:5432/messhall?schema=public`.

> **Warning:** Never commit `.env` files or share real credentials, secrets, or connection strings.

### 4. Prepare the database

Create an empty PostgreSQL database named `messhall`, then generate the Prisma Client and apply the schema:

```bash
pnpm exec prisma generate
pnpm run db:push
```

`db:push` is intended for local development. To apply the committed migration history instead, use `pnpm run db:migrate`.

### 5. Seed development data (optional)

```bash
pnpm run db:seed
```

> **Warning:** The seed script is for local development only. Never run it against production.

### 6. Start the development server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Available Commands

Scripts defined in `package.json`:

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the development server (`next dev`) |
| `pnpm build` | Generate Prisma Client, then build for production (`prisma generate && next build`) |
| `pnpm start` | Start the production server (`next start`) |
| `pnpm lint` | Run Next.js linting (`next lint`) |
| `pnpm run db:push` | Push the Prisma schema to the database (`prisma db push`) |
| `pnpm run db:migrate` | Apply pending migrations (`prisma migrate deploy`) |
| `pnpm run db:seed` | Seed local development data (`tsx prisma/seed.ts`) |
| `pnpm run db:provision` | Provision Admin and Staff accounts (`tsx prisma/provision-accounts.ts`) |
| `pnpm run db:provision-students` | Provision approved student records (`tsx prisma/provision-students.ts`) |
| `pnpm run db:studio` | Open Prisma Studio |

---

## Production Deployment

Messhall runs on **Vercel** (application) and **Neon** (PostgreSQL), with **GitHub** as the source of truth.

### 1. Connect GitHub to Vercel

Import the GitHub repository as a new Vercel project. Vercel detects Next.js automatically and runs `pnpm build`, which generates the Prisma Client before building.

### 2. Configure production environment variables

Set these in the Vercel project settings:

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | Neon **pooled** connection string (application runtime) |
| `JWT_SECRET` | Strong random secret used to sign session tokens |
| `NEXT_PUBLIC_APP_URL` | Public URL of the deployed application |

### 3. Apply migrations

Use the Neon **direct** (non-pooled) connection string for migrations and provisioning.

**PowerShell**

```powershell
$env:DATABASE_URL="your_neon_direct_connection_string"
pnpm run db:migrate
```

**macOS / Linux**

```bash
DATABASE_URL="your_neon_direct_connection_string" pnpm run db:migrate
```

### 4. Provision production accounts

The provisioning script creates the Admin and Staff accounts and is designed to preserve passwords of accounts that already exist.

```powershell
$env:DATABASE_URL="your_neon_direct_connection_string"
$env:ADMIN_EMAIL="your_admin_email"
$env:STAFF_EMAIL="your_staff_email"
$env:ADMIN_INITIAL_PASSWORD="your_admin_password"
$env:STAFF_INITIAL_PASSWORD="your_staff_password"
pnpm run db:provision
```

> **Warning:** Do not run `db:seed` against production, and never publish passwords or connection strings.

### 5. Continuous deployment

Pushing to the production branch (`main`) triggers an automatic Vercel build and deployment.

```bash
git add .
git commit -m "Describe your change"
git push origin main
```

---

## Future Enhancements

The following are **planned ideas, not existing functionality**:

- Real-time attendance monitoring
- Meal demand forecasting
- Automated food wastage analysis
- Advanced billing reports
- Bulk student roster import
- Automated meal and menu notifications
- Enhanced QR verification
- Interactive analytics dashboards
- Mobile application support
- Multi-hostel and multi-campus management

---

<div align="center">

**Messhall** — Campus Dining & Mess Management System

[Live Application](https://messhall-next.vercel.app/) &nbsp;•&nbsp; [Source Code](https://github.com/revanth526/Messhall-Next)

</div>
