# Jyochat

Jyochat is a responsive React + TypeScript messaging experience designed for desktop and mobile. The current build is a polished interactive frontend prototype with local state, dark mode, conversation search, contacts, settings, messaging, contact details, and new-chat flows.

## Run locally

```bash
pnpm install
pnpm dev
```

Create a production build with `pnpm build`.

## Frontend MVC structure

```text
src/
├── models/             # Domain types and local data source
├── controllers/        # State and interaction hooks
├── views/
│   ├── components/     # Reusable design-system and chat components
│   └── pages/          # UI composition only
├── App.tsx             # MVC composition root
└── index.css           # Semantic tokens, theme, and responsive styles
```

```mermaid
flowchart LR
  V[Views] -->|user intent| C[Controllers]
  C -->|read/update| M[Models]
  M -->|typed state| C
  C -->|view state| V
```

## Backend status

Persistent backend provisioning was declined for this Make project, so this repository currently uses an in-memory model rather than pretending to provide working authentication or real-time persistence. The controller boundary is ready to be connected to API and Socket.IO model adapters when a backend is available.

The intended production server contract includes JWT access/refresh authentication, MongoDB persistence, Socket.IO presence and messaging, rate limiting, Zod validation, and a storage adapter for media uploads. No secrets are hardcoded in this frontend.
