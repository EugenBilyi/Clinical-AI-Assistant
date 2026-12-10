# Clinical NIS Frontend

Next.js 15, React 19 and TypeScript frontend for the Clinical NIS application.

## Start the full application

Run from the repository root:

```bash
docker compose up --build
```

Open `http://localhost:3000`.

The frontend proxies `/api/*` to the FastAPI backend. Authentication uses the
same-origin `nis_session` httpOnly cookie.

## Features

- role-based sidebar and dashboards;
- Slovak, English and Ukrainian UI;
- patient search, registration and editing;
- appointment scheduling, status and history;
- doctor visit workspace;
- medical record drafts, completion and amendments;
- vital signs, allergies and therapies;
- administrator users and audit log;
- profile display name, validated and stored on the backend.

## Validation

```bash
npm run typecheck
npm run lint
npm run build
```

In the Docker workflow, the equivalent commands can be run with:

```bash
docker compose exec frontend npm run typecheck
docker compose exec frontend npm run lint
docker compose exec frontend npm run build
```

The three locale message files are in `messages/` and use nested translation
keys. Backend user-entered names and clinical text remain in their original
language.

Active dashboard, patient, appointment, visit and user lists, appointment
details and vital signs refresh every three seconds while the tab is visible.
Patient and clinical detail views are not polled because their read endpoints
create audit events; medical record drafts are not polled to avoid replacing
unsaved edits.

## Component structure

Domain views are composed from small reusable components:

```text
components/
  admin/
    hooks/
    user-table.tsx
    user-dialogs.tsx
  appointments/
    hooks/
    appointment-summary.tsx
    appointment-history.tsx
    appointment-dialogs.tsx
  dashboard/
    hooks/
    metric-card.tsx
    upcoming-appointments.tsx
    recent-patients.tsx
  form/
    form-field.tsx
    form-section.tsx
  patients/
    hooks/
    form-sections.tsx
    patient-banner.tsx
    patient-overview-card.tsx
    patient-appointments.tsx
    patient-side-cards.tsx
    patient-table-toolbar.tsx
    patient-table-row.tsx
  visits/
    hooks/
    medical-record-fields.tsx
    amendment-dialog.tsx
    allergy-panel.tsx
    therapy-panel.tsx
    vitals-form.tsx
    vitals-table.tsx
```

The top-level `*-view`, `*-panel` and `*-form` files orchestrate smaller
components. Network state, mutations and form mapping live in `hooks/`, while
shared form and UI behavior lives in `components/form/` and `components/ui/`.
