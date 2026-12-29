# College ERP | Digital Campus Management

A web-based campus management system designed to consolidate academic, administrative and financial workflows in a shared application.

## Core modules

- Student, parent, teacher and staff records
- Classes, subjects, routines and attendance
- Examinations, seating arrangements and results
- Fee structures, allocations and payments
- Staff salary slips
- Notices, complaints, assignments, study materials and documents
- Audit logs and college-level data organization

## Technology stack

| Layer | Technology |
| --- | --- |
| Application | Next.js 16, React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Persistence | Prisma 7, relational database |
| Authentication libraries | jose, bcryptjs |
| Icons | Lucide React |

## Architecture

The application uses Next.js for its web interface and server-side application logic. Prisma provides typed access to relational data. The schema models colleges, users and academic and administrative entities. College-scoped access and role authorization must be enforced server-side for every protected operation.

## Local development

1. Install a Node.js version compatible with Next.js 16 and Prisma 7.
2. Clone the repository and install dependencies with `npm install`.
3. Configure local environment variables and a development database according to the Prisma configuration. Never use production credentials locally.
4. Generate the Prisma client with `npx prisma generate`.
5. Review the database migration configuration before applying migrations to a disposable development database.
6. Start the application with `npm run dev` and open http://localhost:3000.

## Quality checks

Run `npm run lint` and `npm run build` before submitting changes. Test authorization across roles and colleges, attendance and fee workflows, and database error handling using synthetic records.

## Security

See [SECURITY.md](SECURITY.md) for credential handling and reporting guidance. Do not commit real student records, database exports, credentials or private keys. The presence of authentication libraries and audit models does not constitute a completed security audit.
