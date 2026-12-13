# BuilderSpace

BuilderSpace (also branded “CodeJam” in parts of the UI) is a student collaboration platform prototype. It combines a React web client with an Express API for startup opportunities, hackathons, applications, teams, and shared workspaces.

## What is implemented

- Email/password and Google sign-in routes, with access tokens and refresh-token cookies.
- Startup and hackathon listings, detail pages, creation, updates, and applications.
- Team invitations and builder spaces with member lists, messages, links, and tasks.
- Screening chats, profile updates, statistics, and optional avatar uploads.
- A WebSocket server used to broadcast selected platform updates.

These features require the backend and its configured services. The repository does not include a production data set or a hosted application URL.

## Technology

- Frontend: React 19, TypeScript, Vite, React Router, Tailwind CSS, Radix UI, and Framer Motion.
- Backend: Node.js, Express, TypeScript, Mongoose/MongoDB, Zod, JWT, and WebSocket (`ws`).
- Optional avatar storage: Supabase Storage.

## Repository layout

```text
.
├── src/                 # Vite frontend
├── public/
├── server/
│   ├── src/routes/      # Express API routes
│   ├── src/db/          # Mongoose models and connection
│   └── src/             # Middleware, utilities, and services
├── package.json         # Frontend scripts and dependencies
└── server/package.json  # Backend scripts and dependencies
```

## Local development

Prerequisites: Node.js 18 or later and npm. MongoDB is required for database-backed features. Google OAuth and Supabase are optional unless you use those integrations.

1. Clone the repository and install the frontend dependencies:

   ```bash
   git clone https://github.com/Aahantrikha/BuilderSpace.git
   cd BuilderSpace
   npm install
   ```

2. Configure the backend:

   ```bash
   cd server
   npm install
   ```

   Copy `server/.env.example` to `server/.env`, then set at least `MONGODB_URI` and a strong `JWT_SECRET`. Set Google OAuth variables to enable Google sign-in and Supabase variables to enable avatar uploads. Never commit real credentials.

3. Start the API from the `server` directory:

   ```bash
   npm run dev
   ```

   The API defaults to port 3001. Its health endpoint is `http://localhost:3001/health`.

4. In a second terminal, from the repository root, optionally create a root `.env` with:

   ```env
   VITE_API_URL=http://localhost:3001/api
   ```

   Start the Vite client:

   ```bash
   npm run dev
   ```

   Vite is configured for port 5174. Open `http://localhost:5174`.

## Useful commands

Run these from the repository root for the frontend:

```bash
npm run dev
npm run build
npm run build:check
npm run lint
```

Run these from `server/` for the API:

```bash
npm run dev
npm run build
npm start
npm test
```

## API areas

Routes are mounted under `/api` for authentication, startups, hackathons, applications, teams, builder spaces, screening chats, statistics, and avatar uploads. The backend also exposes `GET /health`. See `server/src/server.ts` and `server/src/routes/` for the route mounts and current behavior.

## Deployment status

The repository contains Cloud Run Dockerfiles, deployment scripts, and deployment guides. The scripts and guides still reference an older `app/` directory layout, while the current frontend and backend live at the repository root and in `server/`. Treat these deployment instructions as stale; they have not been verified against the current layout. No deployment is claimed here.

## Security notes

Use private, strong values for server-side secrets. The frontend OAuth client ID is public configuration; never put the Google client secret or Supabase service key in frontend variables. The access token is stored by the browser client in local storage.

## License

The backend package declares MIT, but this repository does not currently contain a root `LICENSE` file. Check the intended license before redistributing the project.
