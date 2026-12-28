## Care structure
- Demo data lives in `src/data/mock.ts`; data that changes during a demo goes through the in-memory store in `src/lib/demo-store.ts`. Why: there is no backend yet, and one store lets the patient and doctor previews show the same records.
- Sign-in is simulated in `src/components/auth/AuthForm.tsx` with rules in `src/lib/auth-schemas.ts`. Why: the user asked for a front-end-only preview; swap in real accounts when a backend is added.
- Navigation uses TanStack Router file routes (`patient.*.tsx`, `doctor.*.tsx` under layout routes), not React Router. Why: the router is fixed by the stack.
- The app name, tagline and contact email live in `src/lib/brand.ts`, and the logo is drawn only by `src/components/Logo.tsx`. Why: one place to change branding for every page and portal.
- Each portal is a layout route with its own `<role>.*.tsx` pages wrapped in `DashboardShell`; new portals follow the same shape. Why: patient, doctor and later admin portals stay separate and consistent.
