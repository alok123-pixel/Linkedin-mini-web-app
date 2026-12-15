# Brighter — Professional Networking, Hiring & AI Resume Platform

**Brighter** is a full-stack **MERN + Socket.IO** platform built for **Candidates**, **Companies**, and **Admins**. It combines a real-time social feed, bidirectional networking, a company-verified job board with automated email notifications, LinkedIn-style Parent Company & Branch hierarchies, an AI-enhanced resume builder with admin-managed templates, and a live analytics & moderation console.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19 (`^19.3.1`), Vite 8 (`^8.3.6`), React Router DOM 7 (`^7.18.7`), Tailwind CSS 4 (`^4.3.5`), Lucide React, Recharts, React Hot Toast, Axios |
| **Backend** | Node.js (ESM), Express 5 (`^5.3.0`), MongoDB + Mongoose 9 (`^9.13.1`), JWT (`jsonwebtoken`) + `bcrypt`, `cookie-parser`, CORS |
| **Real-Time** | Socket.IO (`^4.8.4`) & `socket.io-client` |
| **Security & Performance** | `helmet`, `compression`, `express-rate-limit`, In-Memory TTL Cache (`Backend/utils/ttlCache.js`) |
| **AI, Media & Email** | OpenAI SDK (`^7.66.0`, OpenAI/Gemini-compatible), `@imagekit/nodejs`, `multer`, `react-pdftotext` (lazy-loaded), `nodemailer` |

---

## Core Features

### Candidate Experience
- **Social Feed & Engagement**: View paginated posts (`10`/page + **Load More Posts**), publish/edit/delete posts, manage own posts (`/my-posts`), save/unsave posts (`/saved-posts`), share direct post links (`/feed?postId=<id>`), like, and comment in real time.
- **Networking**: Discover candidates and verified/active companies (`/network`), send/accept/ignore/remove connection requests, view mutual connections, and inspect public profiles (`/profile/:userId`).
- **Job Board & Applications**: Browse **admin-verified company** jobs with search, employment type, location, department, minimum salary, and experience filters + **Load More Jobs** pagination (`12`/page), apply with a builder resume or uploaded PDF/DOC/DOCX, and track application status (`pending`, `reviewed`, `shortlisted`, `rejected`, `accepted`).
- **AI Resume Builder**: Build and edit resumes using admin-approved templates only, run fast AI enhancement on professional summaries and job descriptions (`OPENAI_ENHANCE_MODEL`), upload PDFs for AI extraction (client-side lazy `react-pdftotext` + backend parsing), print/export PDF, email resumes, and share public read-only URLs (`/resumes/:id`).

### Company Experience
- **Company Profile & Geolocation**: Manage logo (syncing automatically to navbar/sidebar), industry, company size, description, website, and structured location fields with current-location geolocation lookup.
- **Parent Company & Branches Hierarchy**:
  - Link a company account to a **Parent Company** (searching registered companies via `GET /api/companies/directory` with self-link & cycle prevention) so the branch displays a clickable **Parent Company** badge/card and linked subsidiary accounts display under **Affiliated Branches**.
  - Manage **Office Branches** directly inside `/company/profile` where the main office is tagged **Parent Company** (`isMainBranch: true`) and other locations are tagged **Branch**.
  - Visible on both `/company/profile` and public `/profile/:userId` views.
- **Hiring & Verification**: Create, update, and close jobs (`Manage Jobs`), inspect candidate applicants & resumes, and update application statuses (triggering automated Nodemailer emails and in-app notifications). Companies earn an **Admin Verified Badge** (`isVerified`) before their openings appear to candidates.

### Admin Command Center
- **Dedicated Admin Flow**: Separate admin login (`/admin/login`), custom **Admin Landing** (`/admin/landing`), live **Recharts** analytics home (`/admin/home`) with day/week/month/year filters and clickable KPI cards, and moderation hub (`/admin`).
- **Governance & Audit Logs**: Verify companies, restrict/activate users, moderate posts and jobs, manage allowed **Resume Templates**, inspect applications/connections/resumes, and record all actions in `AuditLog`.
- **Real-Time Admin Activity Notifications**: Admins receive live notifications when a candidate or company publishes a post (`post_created` -> `/admin?tab=posts`) or when a company posts a job (`job_created` -> `/admin?tab=jobs`).

---

## Architecture & Directory Layout

```text
Linkedin-mini-web-app/
├── Backend/
│   ├── server.js                      # Express bootstrap, Helmet, gzip, rate limits, routes, shutdown
│   ├── config/                        # db, env, socket, multer, ai, imagekit, email
│   ├── middlewares/                   # auth.middleware.js, errorHandler.middleware.js
│   ├── models/                        # 14 Mongoose schemas + compound indexes
│   ├── controllers/                   # REST business logic (auth, admin, post, job, company, ...)
│   ├── routes/                        # 13 Express route files
│   ├── utils/                         # ttlCache, createNotification, companyHierarchy, emails, seeds
│   ├── scripts/                       # Utility database / verification scripts
│   └── tests/optimization.test.js     # Automated node:test verification suite
└── Frontend/
    ├── vite.config.js                 # React, Tailwind v4, manual vendor chunk groups
    └── src/
        ├── main.jsx                   # ErrorBoundary + BrowserRouter + Auth/Notification Providers
        ├── App.jsx                    # Lazy-loaded routes, MainLayout shell, NotFound fallback
        ├── services/api.js            # Axios client + 401 token refresh mutex
        ├── context/                   # AuthContext & NotificationContext (Socket.IO + room refs)
        ├── hooks/useDebounce.js       # Input debounce hook
        ├── utils/imageUrl.js          # ImageKit responsive URL transforms
        ├── routes/ProtectedRoutes.jsx # Role-based route protection
        ├── components/                # layout, feed, jobs, company, resume, admin, notifications, common
        └── pages/                     # Landing, auth, feed, jobs, network, resume, admin, profile, search
```

---

## Performance Optimizations & Hardening

- **Frontend Code Splitting & Skeletons**: All 22 routes use `React.lazy()` with `PageSkeleton.jsx` Tailwind skeletons; Vite splits `vendor-react`, `vendor-charts`, `vendor-realtime`, and `vendor-ui` chunks; `react-pdftotext` is dynamically imported only on PDF upload (reducing `ResumeDashboard` initial chunk from `404.22 kB` to `11.10 kB`).
- **Persistent Shell**: `MainLayout.jsx` keeps `Navbar` and `Sidebar` mounted across `/feed`, `/jobs`, `/network`, `/profile/:userId`, `/my-posts`, `/saved-posts`, `/notifications`, and `/search`.
- **Targeted Socket.IO Rooms**: `PostCard` uses ref-counted `post:<postId>` room subscriptions so comment events emit via `emitToPostRoom` instead of global broadcasts.
- **Backend Caching & Indexes**: `ttlCache.js` caches admin stats/analytics (`30s`) and resume templates (`5m`) with automatic invalidation on admin writes; MongoDB compound indexes and `.lean()` / `.select()` projections optimize hot queries.
- **Security & Error Handling**: `helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } })`, `compression()`, `trust proxy`, `authLimiter` & `aiLimiter`, `/api/health`, JSON 404 fallback, global `errorHandler`, `ErrorBoundary`, and `SIGINT`/`SIGTERM` graceful shutdown.

---

## Getting Started

### 1. Environment Variables

Create `Backend/.env`:

```env
MONGO_URL=mongodb+srv://<user>:<password>@<cluster>/<db>
PORT=3000
ORIGIN=http://localhost:5173

ACCESS_TOKEN_SECRET=your_access_secret
ACCESS_TOKEN_EXPIRES_IN=15m
REFRESH_TOKEN_SECRET=your_refresh_secret
REFRESH_TOKEN_EXPIRES_IN=7d

ADMIN_NAME=Platform Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your_admin_password

OPENAI_API_KEY=your_ai_api_key
OPENAI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/
OPENAI_MODEL=gemini-2.5-flash
OPENAI_ENHANCE_MODEL=gemini-flash-lite-latest
OPENAI_FALLBACK_MODEL=gemini-2.5-flash

IMAGEKIT_PUBLIC_KEY=your_imagekit_public_key
IMAGEKIT_PRIVATE_KEY=your_imagekit_private_key

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
NODEMAILER_USER=your_email@example.com
NODEMAILER_PASSWORD=your_app_password
```

Create `Frontend/.env`:

```env
VITE_API_URL=http://localhost:3000/api
```

### 2. Install & Run Locally

```bash
# 1. Start Backend
cd Backend
npm install
npm run server   # Development (nodemon)
# npm start      # Production (node server.js)

# 2. Start Frontend (in a second terminal)
cd Frontend
npm install
npm run dev
```

---

## Scripts, Linting & Tests

### Backend (`Backend/`)
- `npm run server` — Start Express + Socket.IO server with `nodemon`
- `npm start` — Run production server (`node server.js`)
- `npm test` — Run automated `node:test` verification suite (`tests/*.test.js`)

### Frontend (`Frontend/`)
- `npm run dev` — Start Vite development server (`http://localhost:5173`)
- `npm run lint` — Run ESLint across all frontend source files
- `npm run build` — Build production bundle into `Frontend/dist/`
- `npm run preview` — Preview production build locally
