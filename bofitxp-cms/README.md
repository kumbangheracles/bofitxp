# CMS Starter Kit
React + Vite + TS, React Router 7, Tailwind v4, shadcn/ui, TanStack Query, Axios, JWT auth (admin-only).

    cp .env.example .env && npm install && npm run dev

Auth: react-auth-kit (cookie store, no localStorage). Flow: POST /auth/login -> JWT string in `data`,
then GET /auth/me with that token; only role admin is signed in. Register -> email code -> /activation.

Endpoints used (edit `src/features/auth/api.ts` to match your routes):
/auth/login, /auth/me, /auth/register, /auth/activation, /auth/resend-activation

Add more shadcn components: `npx shadcn@latest add table select ...`
