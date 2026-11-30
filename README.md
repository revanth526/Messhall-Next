# Messhall | Campus Dining & Mess Management Platform

<p align="center">
  <strong>A smarter way to manage campus dining operations.</strong>
</p>

<p align="center">
  <a href="https://messhall-next.vercel.app/"><strong>Live Application</strong></a>
  &nbsp; • &nbsp;
  <a href="https://github.com/revanth526/Messhall-Next"><strong>GitHub Repository</strong></a>
</p>

---

## 1. Project Overview

**Messhall** is a full-stack campus dining and hostel mess management platform designed to digitize and streamline everyday dining operations.

The platform connects students, mess staff, and administrators through a unified system for meal participation, attendance verification, menu publishing, billing, feedback, and kitchen operations.

It replaces fragmented manual processes with a centralized digital workflow, helping institutions improve operational efficiency, maintain accurate meal records, reduce food wastage, and provide greater transparency in dining services.

The application follows a role-based architecture with dedicated portals for students, staff, and administrators.

**Live Application:** https://messhall-next.vercel.app/

---

## 2. Key Features

### Student Portal

Designed to give students control and visibility over their dining activities.

- Secure student authentication using roll number and password.
- QR/pass-code-based meal passes.
- Daily meal opt-in and skip functionality.
- Meal rebate tracking for skipped meals.
- Monthly billing and transaction ledger.
- Meal participation history.
- Feedback submission for individual meals.
- Access to published dining menus and serving schedules.

### Staff Portal

Provides mess staff with tools for daily meal verification and kitchen operations.

- Secure staff authentication.
- Meal verification using pass codes or student roll numbers.
- Duplicate meal check-in prevention.
- Student meal attendance tracking.
- Kitchen preparation logging.
- Food wastage recording.
- Daily meal operation management.

### Administration Portal

Provides administrators with centralized control over campus dining operations.

- Create, edit, and publish meal menus.
- Manage approved student registrations.
- Maintain the student eligibility whitelist.
- Monitor meal attendance and participation.
- View food wastage analytics.
- Access student billing and ledger records.
- Monitor dining operations through centralized dashboards.

### Public Dining Board

Provides a public-facing view of dining information.

- Published breakfast, lunch, and dinner menus.
- Meal serving windows.
- Calorie information.
- Meal rebate information.
- Accessible without authentication.

### Authentication & Access Control

- Role-based access for Admin, Staff, and Students.
- Secure password hashing using bcryptjs.
- JWT-based authentication using jose.
- HTTP-only session cookies.
- Protected application routes.
- Input validation using Zod.
- Student registration restricted to approved student records.

---

## 3. System Architecture

Messhall follows a full-stack application architecture using Next.js App Router.

The frontend, backend API routes, authentication logic, and database access are integrated into a single Next.js application.

```text
                 MESSHALL PLATFORM
                         |
              Next.js 15 Application
                         |
          +--------------+--------------+
          |              |              |
      Student         Staff          Admin
       Portal         Portal         Portal
          |              |              |
          +--------------+--------------+
                         |
                  API Routes
                         |
          +--------------+--------------+
          |              |              |
       Authentication  Validation    Business Logic
          |              |              |
          +--------------+--------------+
                         |
                    Prisma ORM
                         |
                 PostgreSQL Database
                         |
                   Neon Hosting
```

### Deployment Architecture

```text
       Developer
           |
       GitHub Repo
           |
        Main Branch
           |
       Vercel Build
           |
     Next.js Application
           |
       Neon Database
       PostgreSQL
```

---

## 4. Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Framework | Next.js 15 | Full-stack application framework |
| Frontend | React 19 | Component-based user interface |
| Language | TypeScript | Type safety and maintainability |
| Styling | Tailwind CSS v4 | Responsive interface styling |
| Backend | Next.js API Routes | Application APIs and business logic |
| Database | PostgreSQL | Relational data storage |
| ORM | Prisma | Database access and schema management |
| Database Hosting | Neon | Managed PostgreSQL hosting |
| Authentication | jose | JWT generation and verification |
| Password Security | bcryptjs | Password hashing and comparison |
| Validation | Zod | Request validation |
| Package Manager | pnpm | Dependency management |
| Version Control | Git and GitHub | Source code management |
| Deployment | Vercel | Application hosting |

---

## 5. Project Structure

```text
Messhall-Next/
│
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   ├── seed.ts
│   ├── provision-accounts.ts
│   └── provision-students.ts
│
├── public/
│   └── Static assets
│
├── src/
│   │
│   ├── app/
│   │   ├── api/
│   │   │   ├── admin/
│   │   │   ├── auth/
│   │   │   ├── staff/
│   │   │   └── student/
│   │   │
│   │   ├── admin/
│   │   ├── staff/
│   │   ├── student/
│   │   ├── login/
│   │   ├── register/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   │
│   ├── components/
│   │
│   ├── lib/
│   │
│   └── middleware.ts
│
├── .env.example
├── .gitignore
├── package.json
├── pnpm-lock.yaml
├── tsconfig.json
└── README.md
```

---

## 6. Database Design

The application uses PostgreSQL with Prisma ORM to manage structured relational data.

Core database models include:

| Model | Responsibility |
|---|---|
| `User` | Student, Staff, and Admin accounts |
| `MenuSlot` | Scheduled meal menus |
| `MealParticipation` | Student meal participation and attendance |
| `LedgerEntry` | Billing and rebate transactions |
| `FeedbackEntry` | Student meal feedback |
| `KitchenPrepLog` | Kitchen preparation records |
| `ApprovedStudent` | Student registration eligibility |

The database schema is maintained through Prisma migrations.

---

## 7. Getting Started

Follow these instructions to run Messhall locally.

### Prerequisites

Install the following:

- Node.js (LTS recommended)
- pnpm
- PostgreSQL
- Git

### Step 1: Clone the repository

```bash
git clone https://github.com/revanth526/Messhall-Next.git

cd Messhall-Next
```

### Step 2: Install dependencies

```bash
pnpm install
```

### Step 3: Configure environment variables

Create a `.env` file using `.env.example` as a reference.

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/messhall?schema=public"

JWT_SECRET="your-secure-random-secret-of-at-least-32-characters"

NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

Use your own PostgreSQL credentials and a strong random JWT secret.

Never commit `.env` files or expose production credentials.

### Step 4: Initialize the local database

Generate Prisma Client and synchronize your local development database:

```bash
pnpm exec prisma db push

pnpm exec prisma generate
```

### Step 5: Seed development data (optional)

```bash
pnpm run db:seed
```

This is intended for local development only. Never run the seed command against production.

### Step 6: Start the application

```bash
pnpm dev
```

Visit:

http://localhost:3000

---

## 8. Available Commands

| Command | Description |
|---|---|
| `pnpm dev` | Start the local development server |
| `pnpm build` | Generate Prisma Client and build for production |
| `pnpm start` | Start the production server |
| `pnpm lint` | Run ESLint |
| `pnpm run db:push` | Synchronize the Prisma schema with the database |
| `pnpm run db:migrate` | Apply pending Prisma migrations |
| `pnpm run db:seed` | Insert local development sample data |
| `pnpm run db:provision` | Provision Admin and Staff accounts |
| `pnpm run db:provision-students` | Provision approved student records |
| `pnpm run db:studio` | Open Prisma Studio |

---

## 9. Production Deployment

Messhall is deployed using Vercel and Neon PostgreSQL.

### Live Deployment

**Production URL:** https://messhall-next.vercel.app/

### Hosting Configuration

| Service | Platform |
|---|---|
| Application Hosting | Vercel |
| Database Hosting | Neon PostgreSQL |
| Source Code | GitHub |
| Framework | Next.js |

### Environment Variables

Configure the following variables in the Vercel project settings.

| Variable | Description |
|---|---|
| `DATABASE_URL` | Neon pooled PostgreSQL connection string |
| `JWT_SECRET` | Secure JWT signing secret |
| `ADMIN_EMAIL` | Production administrator email |
| `STAFF_EMAIL` | Production staff email |
| `NEXT_PUBLIC_APP_URL` | Public application URL |

Use the Neon direct connection string for Prisma migration and provisioning commands, and the pooled connection string for the Vercel application runtime.

### Database Migrations

Apply database migrations using the direct Neon connection string:

```powershell
$env:DATABASE_URL="YOUR_NEON_DIRECT_CONNECTION_STRING"

pnpm run db:migrate
```

### Production Account Provisioning

The application includes an account provisioning script for Admin and Staff accounts.

```powershell
$env:DATABASE_URL="YOUR_NEON_DIRECT_CONNECTION_STRING"

$env:ADMIN_EMAIL="admin@messhall.edu"
$env:STAFF_EMAIL="staff@messhall.edu"

$env:ADMIN_INITIAL_PASSWORD="YOUR_ADMIN_PASSWORD"
$env:STAFF_INITIAL_PASSWORD="YOUR_STAFF_PASSWORD"

pnpm run db:provision
```

The provisioning script is designed to preserve existing passwords when the target accounts already exist.

Never publish passwords, database URLs, or authentication secrets.

### Continuous Deployment

The GitHub repository is connected to Vercel.

When changes are pushed to the configured production branch, Vercel automatically builds and deploys the updated application.

```bash
git add .

git commit -m "Update Messhall application"

git push origin main
```

The production deployment URL remains the same across subsequent deployments.

---

## 10. Security & Reliability

Security and data integrity are important parts of the platform.

- Passwords are stored as bcrypt hashes.
- JWT sessions use HTTP-only cookies.
- Authentication requires a configured JWT secret.
- Protected routes enforce role-based access.
- Student registration checks approved eligibility.
- Duplicate meal check-ins are prevented.
- Prisma provides structured database access.
- Production database credentials are stored in environment variables.
- Production schema changes use migrations.
- Local development and production databases are kept separate.

---

## 11. Future Enhancements

Potential improvements to expand the platform include:

- Real-time meal attendance monitoring.
- Predictive meal demand forecasting.
- Automated food wastage analysis.
- Advanced student billing reports.
- Bulk student roster imports.
- Automated notifications for meal schedules.
- Enhanced QR-based verification.
- Interactive analytics dashboards.
- Mobile application support.
- Multi-hostel and multi-campus management.

---

## 12. Project Goals

Messhall aims to provide a centralized digital solution for campus dining management.

Its primary goals are to:

1. Reduce manual administrative work.
2. Improve meal attendance accuracy.
3. Provide transparent student billing.
4. Encourage responsible meal participation.
5. Improve kitchen preparation planning.
6. Reduce unnecessary food wastage.
7. Simplify communication between students, staff, and administrators.

---

## 13. Author & Repository

**Project:** Messhall – Campus Dining & Mess Management System

**Repository:** https://github.com/revanth526/Messhall-Next

**Live Application:** https://messhall-next.vercel.app/

**Built With:** Next.js, TypeScript, Tailwind CSS, PostgreSQL, Prisma, Neon, and Vercel.

---

<p align="center">
  <strong>Messhall — Making Campus Dining Smarter, Simpler, and More Efficient.</strong>
</p>
