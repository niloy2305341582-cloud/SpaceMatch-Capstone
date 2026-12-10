# SpaceMatch

**An AI-assisted marketplace for discovering and requesting small commercial spaces.**

SpaceMatch connects space owners with small-business renters. Owners can publish and manage listings; renters can search, compare and request spaces; an administrator reviews listings and handles reports. The recommendation service ranks available listings against a renter's preferences using weighted multi-criteria scoring and TF-IDF semantic similarity.

> This is an academic capstone implementation. Demo listings and demo accounts are sample data. A recommendation score is guidance, not a guarantee that a space is suitable or verified.

## Technology

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | React 18, Vite, custom CSS, React Router | Responsive marketplace and role-based workspaces |
| API | Node.js, Express, REST, Zod | Authentication, authorization, listing and booking workflows |
| Database | PostgreSQL, Prisma ORM | Persistent users, spaces, bookings and reports |
| AI service | Python, FastAPI, scikit-learn | Weighted compatibility scoring and TF-IDF cosine similarity |
| Security | bcrypt, JWT, Helmet, CORS, rate limiting | Password hashing, protected routes and basic API hardening |
| Version control | Git and GitHub | Source control and collaboration |

## Project structure

```text
SpaceMatch/
├── ai-service/
│   ├── app/main.py              # Recommendation service
│   └── requirements.txt
├── backend/
│   ├── prisma/schema.prisma     # PostgreSQL data model
│   ├── prisma/seed.js           # Demo users and listings
│   ├── src/
│   │   ├── app.js               # Express app and middleware
│   │   ├── server.js            # API entry point
│   │   ├── routes.js            # REST endpoints and workflows
│   │   ├── middleware.js        # JWT, roles and error handling
│   │   ├── upload.js            # Image upload validation
│   │   ├── ai.js                # AI-service client and fallback
│   │   └── db.js                # Prisma client
│   └── uploads/                 # Local development image uploads
├── frontend/
│   ├── src/components/          # Layout, cards and shared UI
│   ├── src/pages/               # Explore, auth, renter, owner and admin
│   ├── src/api.js               # API client
│   ├── src/auth.jsx             # Authentication context
│   └── src/styles.css           # Responsive visual system
├── docker-compose.yml           # Local PostgreSQL service
└── README.md
```

## Features implemented

### Renter
- Register, sign in, sign out and edit profile details.
- Browse approved, available spaces.
- Search by keyword and filter by location, business type, rent, size and facilities.
- Enter rental duration and business requirements.
- Receive ranked recommendations with compatibility score and explanation.
- Compare up to three spaces side by side.
- View listing details and submit booking requests.
- Track request status and cancel pending or accepted requests.
- Report a listing for review.

### Owner
- Register with the owner role.
- Create listings with location, address, rent, size, business suitability, facilities, rental term and up to five photos.
- Edit or delete own listings.
- Toggle listing availability.
- View incoming requests and accept or reject pending requests.
- New listings and material edits enter the admin review queue before being shown publicly.

### Administrator
- View marketplace summary counts.
- Review and approve/reject listings.
- View user accounts and enable/disable access.
- Monitor booking activity.
- Review, resolve or dismiss user reports.

### Recommendation method

The AI service currently uses a transparent hybrid ranking approach:

| Criterion | Weight |
|---|---:|
| Location | 20% |
| Budget | 25% |
| Business suitability | 20% |
| Required size | 15% |
| Facilities | 15% |
| Rental duration | 5% |

TF-IDF vectorization and cosine similarity provide a semantic signal between the renter's intended business/query and the listing's business type, name and description. That signal contributes to the business-suitability score. The final score is a weighted compatibility score, not a probability and not a model trained on historical rental outcomes. The Node API also has a transparent scoring fallback if the Python service is unavailable.

## Requirements

- Node.js 20 or newer and npm.
- Python 3.10 or newer (3.11 recommended).
- Docker Desktop with Docker Compose, or a local PostgreSQL 16 instance.
- Git.

## Run locally on Windows

Open **four terminals**. Commands below are for PowerShell.

### 1. Get the project and configure environment files

```powershell
git clone YOUR_GITHUB_REPOSITORY_URL
cd SpaceMatch
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

If you downloaded the ZIP instead, extract it and open the extracted `SpaceMatch` folder in VS Code.

Open `backend/.env` and replace `JWT_SECRET` with a long random value. Keep `.env` files private; they are ignored by Git.

### 2. Start PostgreSQL

From the project root:

```powershell
docker compose up -d postgres
```

Wait until the container is healthy. If you already have PostgreSQL installed, use its connection string in `backend/.env` instead.

### 3. Start the backend API

```powershell
cd backend
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

The API runs at `http://localhost:5000`. Check `http://localhost:5000/api/health` in your browser.

### 4. Start the AI recommendation service

In a new terminal, from the project root:

```powershell
cd ai-service
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The health endpoint is `http://localhost:8000/health`; interactive API documentation is at `http://localhost:8000/docs`.

If PowerShell blocks virtual-environment activation, run `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` in that terminal and activate again.

### 5. Start the frontend

In another terminal, from the project root:

```powershell
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite, normally `http://localhost:5173`.

## Demo accounts

All three accounts use the same demo password: **`SpaceMatch@123`**.

| Role | Email | What to demonstrate |
|---|---|---|
| Renter | `renter@spacematch.demo` | Search, recommendations, compare and booking requests |
| Owner | `owner@spacematch.demo` | Listing management and booking decisions |
| Admin | `admin@spacematch.demo` | Listing approval, user access and reports |

Change or remove these accounts before any public deployment. Never use demo credentials in production.

## API overview

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create renter/owner account |
| POST | `/api/auth/login` | Public | Sign in |
| GET | `/api/auth/me` | Signed in | Current account |
| PATCH | `/api/users/me` | Signed in | Update profile |
| GET | `/api/spaces` | Public | Search approved spaces |
| GET | `/api/spaces/mine` | Owner/Admin | Own listings |
| POST | `/api/spaces/recommend` | Public | Ranked recommendations |
| POST | `/api/spaces` | Owner | Create listing and upload images |
| PATCH | `/api/spaces/:id` | Owner | Edit listing |
| PATCH | `/api/spaces/:id/availability` | Owner | Toggle availability |
| DELETE | `/api/spaces/:id` | Owner | Delete listing when no active booking exists |
| POST | `/api/bookings` | Renter | Request a space |
| GET | `/api/bookings/mine` | Renter | Own requests |
| GET | `/api/bookings/incoming` | Owner | Requests for own listings |
| PATCH | `/api/bookings/:id/status` | Owner | Accept/reject request |
| PATCH | `/api/bookings/:id/cancel` | Renter | Cancel own request |
| POST | `/api/reports` | Signed in | Report a listing |
| GET | `/api/admin/overview` | Admin | Dashboard metrics |
| GET | `/api/admin/spaces` | Admin | Review listings |
| PATCH | `/api/admin/spaces/:id/status` | Admin | Approve/reject listing |
| GET | `/api/admin/users` | Admin | View users |
| PATCH | `/api/admin/users/:id/active` | Admin | Enable/disable user |
| GET | `/api/admin/bookings` | Admin | Monitor bookings |
| GET | `/api/admin/reports` | Admin | Review reports |
| PATCH | `/api/admin/reports/:id/status` | Admin | Resolve/dismiss report |

## Booking and availability rules

- A renter can have one pending or accepted request per space at a time.
- Only the owner of a listing can accept or reject its pending requests.
- Accepting a request marks the space unavailable and automatically rejects other pending requests for that same space.
- Cancelling an accepted request makes the space available again.
- A listing cannot be deleted while it has a pending or accepted booking.
- Only approved and available listings appear in public search and recommendations.

## Image storage note

For local development, uploaded images are stored in `backend/uploads` and served from `/uploads`. This is intentionally simple for an academic project. Before deploying to a platform with ephemeral filesystems, move uploads to persistent object storage (for example Cloudinary or S3-compatible storage) and store the resulting URLs in PostgreSQL.

## Testing and verification

```powershell
# Backend syntax check (from backend)
node --check src/server.js
node --check src/routes.js

# Frontend production build (from frontend)
npm run build

# AI service syntax check and unit tests (from ai-service)
py -m py_compile app/main.py
py -m pytest -q
```

Also test the complete user journey with the three demo roles. The project should not be considered production-ready until you have run it against a real PostgreSQL instance, tested the role boundaries and booking concurrency, and configured persistent image storage and production secrets.

## Deployment outline

- PostgreSQL: managed PostgreSQL such as Neon, Supabase or Render PostgreSQL.
- Backend: Render, Railway or another Node.js host. Set all backend environment variables and use a persistent upload service.
- AI service: deploy the FastAPI service separately and set `AI_SERVICE_URL` on the backend to its private/public service URL.
- Frontend: Vercel or Netlify. Set `VITE_API_URL` to the deployed backend API URL.
- Update backend `FRONTEND_URL` to the deployed frontend origin and use a strong `JWT_SECRET`.

Deployment is not configured by this source bundle; create the services and add their secrets in the hosting dashboards.

## Scope and honest limitations

Included in the initial implementation: the marketplace, role-based workflows, booking requests, listing moderation, reports and the recommendation engine. Online payments, legally binding rental agreements, ownership verification, escrow, property inspection and a mobile app remain future work, consistent with the capstone scope. Listings are owner-submitted and are not independently verified.

## Team

Project presentation credits: Nayeem Mohammad Niloy, Rezvi Hasan Alif and Habibur Rahman Prince.
