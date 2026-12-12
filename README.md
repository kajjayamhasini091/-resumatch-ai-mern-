# ResuMatch AI — ATS Resume Builder & Job Match Analyzer (MERN Stack)

ResuMatch AI is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) web application that helps students and early-career developers build structured, ATS-friendly resumes, evaluate resume completeness, match resumes against real job descriptions, and track skill gaps over time.

---

## Features & Functionality

1. **Authentication & User Isolation (JWT + bcryptjs)**
   - Register (`POST /api/auth/register`), Sign In (`POST /api/auth/login`), and restore active sessions (`GET /api/auth/me`).
   - All resume and analysis history queries are scoped to the authenticated user (`req.user._id`).
2. **Resume Builder & Dynamic Sections**
   - Build resumes from scratch with Personal Information, Professional Summary, Skills, Education, Projects, and Experience/Internships.
   - Includes a one-click **Load Sample Student Resume** helper for fast testing and demonstration.
   - Full CRUD persisted in MongoDB (`GET`, `POST`, `PUT`, `DELETE` `/api/resumes`).
3. **Live Resume Preview, Templates & PDF Export**
   - Switch between 3 live templates: `Modern`, `Classic`, and `Compact`.
   - Print or export as a clean PDF using the built-in `@media print` stylesheet (`Download / Print PDF`).
4. **Rule-Based ATS Readiness Analyzer (`POST /api/analyze`)**
   - Evaluates resumes on a transparent **0–100** rubric: Contact Info (`20`), Summary (`15`), Skills (`20`), Projects & Quantified Impact (`30`), and Education (`15`).
   - Highlights weak sections, existing strengths, and actionable writing fixes.
5. **Job Description Matcher (`POST /api/match`)**
   - Extracts technical skills and aliases (e.g., `NodeJS`/`Node.js`, `ReactJS`/`React`, `RESTful`/`REST API`) from any pasted job description.
   - Computes keyword match percentage, lists **Matched Skills** vs **Missing Skills**, and suggests learning resources for missing skills.
6. **Dashboard & Persistent History (`GET /api/analysis/history`)**
   - Displays saved resumes, latest ATS score, latest JD match percentage, and a chronological analysis history log.

---

## Technologies Used

- **Frontend:** React 18, Vite, Axios, CSS (`@media print` PDF export), Vitest
- **Backend:** Node.js, Express.js, Mongoose, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv`
- **Database:** MongoDB Atlas (Mongoose ODM)
- **Testing:** Vitest + Supertest

---

## Application Architecture

```text
resumatch-ai/
├── client/                        # React + Vite frontend
│   ├── src/
│   │   ├── components/            # AuthForm, Dashboard, ResumeForm, ResumePreview, AnalyzerPanel
│   │   ├── context/               # AuthContext (JWT session state)
│   │   ├── services/              # Axios API client & error formatting
│   │   ├── tests/                 # Frontend helper unit tests (Vitest)
│   │   ├── utils/                 # Resume defaults, sample loader, skill parsers
│   │   ├── App.jsx
│   │   └── styles.css
│   ├── vite.config.js             # Dev proxy (/api -> http://localhost:5000)
│   └── package.json
├── server/                        # Node.js + Express + MongoDB backend
│   ├── config/db.js               # Mongoose connection helper
│   ├── controllers/               # authController, resumeController, analysisController
│   ├── middleware/                # requireAuth (JWT), notFoundHandler, errorHandler
│   ├── models/                    # User, Resume, AnalysisHistory schemas
│   ├── routes/                    # authRoutes, resumeRoutes, analysisRoutes
│   ├── services/atsAnalyzer.js    # Rule-based ATS scorer & JD keyword matcher
│   ├── tests/                     # Unit tests (atsAnalyzer) & API tests (Supertest)
│   ├── app.js                     # Express app factory
│   ├── server.js                  # HTTP server entry point
│   ├── .env.example
│   └── package.json
└── README.md
```

### REST API Endpoints

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check |
| `POST` | `/api/auth/register` | Public | Register a new user |
| `POST` | `/api/auth/login` | Public | Authenticate user & issue JWT |
| `GET` | `/api/auth/me` | Bearer | Get current user profile |
| `GET` | `/api/resumes` | Bearer | List user's saved resumes |
| `POST` | `/api/resumes` | Bearer | Create a new resume |
| `GET` | `/api/resumes/:id` | Bearer | Fetch one owned resume |
| `PUT` | `/api/resumes/:id` | Bearer | Update an owned resume |
| `DELETE` | `/api/resumes/:id` | Bearer | Delete an owned resume |
| `POST` | `/api/analyze` | Bearer | Run ATS readiness check & save history |
| `POST` | `/api/match` | Bearer | Match resume against JD & save history |
| `GET` | `/api/analysis/history` | Bearer | Fetch past ATS & JD match records |

---

## Setup & Installation

### Prerequisites
- Node.js `v18+` (tested on `v24.16.0`) and npm
- MongoDB Atlas URI (or local MongoDB instance)

### 1. Clone the repository
```bash
git clone https://github.com/<your-username>/resumatch-ai.git
cd resumatch-ai
```

### 2. Configure and install the Backend (`server/`)
```bash
cd server
npm install
copy .env.example .env
```
Edit `server/.env` with your MongoDB connection string and JWT secret:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/resumatch-ai?retryWrites=true&w=majority
JWT_SECRET=your_random_secret_string
CLIENT_URL=http://localhost:5173
```

### 3. Install the Frontend (`client/`)
```bash
cd ../client
npm install
```

---

## Running the Application & Tests

### Run Automated Tests
```bash
# Backend unit & Supertest API tests
cd server
npm test

# Frontend helper unit tests & production build check
cd ../client
npm test
npm run build
```

### Start Development Servers (2 terminals)
- **Terminal 1 (Backend API on `http://localhost:5000`):**
  ```bash
  cd server
  npm run dev
  ```
- **Terminal 2 (React Frontend on `http://localhost:5173`):**
  ```bash
  cd client
  npm run dev
  ```

---

## Screenshots & Demonstration

*(Add screenshots inside `docs/screenshots/` after running locally and update the paths below:)*
- `docs/screenshots/01-login-dashboard.png` — Authentication & Dashboard overview
- `docs/screenshots/02-resume-builder-preview.png` — Split-screen Resume Builder & Live Template Preview
- `docs/screenshots/03-ats-job-matcher.png` — ATS Score & Job Description Skill Gap Report

---

## Known Limitations

- The ATS and Job Matcher uses a deterministic rule-based skill dictionary (`SKILL_CATALOG`) rather than semantic NLP/LLM embeddings, so specialized domain terms outside the catalog are not automatically extracted.
- PDF export uses browser print styling (`window.print()` / Save as PDF) rather than server-side DOCX/PDF binary generation.
- Email verification and password reset flows are omitted in this MVP.

---

## AI Development Experience (Code0 / CodeZero VS Code Extension)

During development, **Code0 (`frigga.code0`)** was used inside VS Code to understand, debug, and verify the codebase across the following tasks *(complete after running your 3–5 prompts on `resumatch-ai` in VS Code)*:

1. **Task 1 — Backend Architecture & Ownership Review:** Used CodeZero to trace request flow from `server/routes/` through `requireAuth` (`server/middleware/auth.js`) to Mongoose queries in `server/controllers/resumeController.js`, and independently verified that every query scopes by `{ user: req.user._id }`.
2. **Task 2 — Debugging Skill Boundary & 404 Middleware Issues:** Investigated failing Vitest/Supertest assertions in `server/tests/`—identified the `.js` boundary false positive in `server/services/atsAnalyzer.js` (`Node.js` matching `js`) and the `router.use(requireAuth)` 404 interception in `server/routes/analysisRoutes.js`.
3. **Task 3 — Frontend API & Auth Flow Inspection:** Reviewed `client/src/services/api.js` and `client/src/context/AuthContext.jsx` to verify Bearer token injection and 401 session fallback handling.
4. **Task 4 — Print Stylesheet & Component Verification:** *(Add your verified CodeZero observation here before pushing.)*
