# AI Rules for EduWellness

## Tech Stack
- Next.js 14 (App Router) with React 18 and TypeScript. Pages live in `app/`, each as `app/<route>/page.tsx`.
- Server endpoints are Route Handlers in `app/api/<name>/route.ts`, using `NextResponse`.
- Styling with Tailwind CSS 3 (`tailwind.config.js`, `app/globals.css`). Use utility classes, not custom CSS files, for components.
- Icons come from `lucide-react`.
- Charts use `recharts`.
- Data is stored in Supabase through `@supabase/supabase-js` (shared client in `lib/supabase.ts`). `@supabase/ssr` is installed for server-side Supabase work.
- Shared logic lives in `lib/` (`lib/auth.ts` for the session, `lib/health.ts` for health status and advice). Reusable UI lives in `components/`.
- The UI language is Indonesian (`<html lang="id">`). Write new user-facing text in Indonesian unless the user asks otherwise.

## Library Rules
- Icons: use `lucide-react` only. Do not add another icon package or inline SVG icon sets.
- Charts: use `recharts`. Do not add another charting library.
- Database and data access: use `lib/supabase.ts` for the Supabase client. Do not create new clients in components.
- Server-only data work (API routes, anything that needs secrets) belongs in `app/api/` route handlers, not in client components.
- Styling: Tailwind utility classes only. Keep new colors and spacing consistent with `DESIGN.md`.
- Client state: React hooks (`useState`, `useEffect`). Do not add a state library unless the user asks for one.
- Forms and validation: plain React with explicit checks. Do not add a form library for a single form.
- Do not add a UI kit (such as shadcn/ui or Material UI) on top of the current components without asking first.
- Do not add new packages without a clear need. Prefer what is already in `package.json`.

## Code Rules
- Use TypeScript types for data shapes. Shared types go in `lib/`.
- Use the `@/` path alias for imports from the project root (for example `@/lib/supabase`).
- Keep components small and in `components/`. Pages in `app/` compose them.
- Never store passwords or other secrets in `localStorage`, component state, or client-side code. Keep secrets in environment variables used by server code.
- Use the publishable Supabase key only on the client. Never expose a service-role key.
- Each new route handler must validate its input and return clear error statuses (400 for missing fields).

## Product Context
- Read `PRODUCT.md` for who the app is for and what it must do.
- Read `DESIGN.md` for the visual system before changing UI.
