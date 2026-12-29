# Algoeve Digital Campus

Algoeve brings student records, family notices, teaching tasks, examinations and college operations into role-specific workspaces. The campus directory groups the 13 roles under Academics, Leadership and Operations.

## Run the local demonstration

Install Node.js 22 and run the following commands from the repository root.

~~~powershell
npm ci
Copy-Item .env.example .env.local
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
~~~

Save the generated value as JWT_SECRET in .env.local. Set ERP_DEMO_ENABLED=true and choose your own ERP_DEMO_PASSWORD. Start the app with the following command.

~~~powershell
npm run dev -- --hostname 127.0.0.1 --port 3001
~~~

Open http://127.0.0.1:3001/login, select a sample role and enter your local demo password. The demo runs in development mode. Sample accounts cover students, families, faculty, college leadership and operational departments.

## Explore the application

- Use the student workspace to review attendance, study materials and exam results.
- Open the family notice board to read dated announcements. The AD and BS controls change the displayed calendar.
- Use the Campus Assistant for study questions. The optional inference service lives under services/ai. Student attendance and balance lookups use separate tools.

## Implementation

Next.js App Router serves the pages and API routes. React components share navigation, calendar preferences and theme settings. The Prisma schema describes the PostgreSQL data model. The database adapter in this checkout deliberately runs offline, and several modules use sample records or local files. Database-backed workflows and production deployment require further integration and testing.

## Verification

~~~powershell
node --import tsx --test tests/ai-gateway.test.mjs
npm run build -- --webpack
~~~
