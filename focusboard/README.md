# FocusBoard 📋

A lightweight full-stack productivity app for focused project planning and progress snapshots. Built with Flask + React.

**Plan → Work → Snapshot.**

---

## Features

- 🔐 JWT-based user authentication (signup / login)
- 📁 Projects — full CRUD
- ✅ Tasks — kanban board with status, priority, due dates
- 📝 Notes — free-form notes linked to projects or tasks
- 📊 Snapshot Reports — server-side aggregation saved to DB

---

## Tech Stack

| Layer | Tech |
|---|---|
| Backend | Flask, SQLAlchemy, Flask-Migrate, Flask-JWT-Extended, Flask-CORS |
| Database | PostgreSQL |
| Frontend | React 18, React Router v6, Vite |
| Styling | CSS custom properties (dark theme) |

---

## Project Structure

```
focusboard/
├── backend/
│   ├── app.py            # Flask app factory
│   ├── config.py         # Environment config
│   ├── models.py         # SQLAlchemy models
│   ├── routes/
│   │   ├── auth.py       # POST /api/auth/signup, /login, /me
│   │   ├── projects.py   # CRUD /api/projects
│   │   ├── tasks.py      # CRUD /api/tasks
│   │   ├── notes.py      # CRUD /api/notes
│   │   └── reports.py    # POST /api/reports/project/:id/generate
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── api/client.js       # All API calls (auth, projects, tasks, notes, reports)
    │   ├── context/AuthContext.jsx
    │   ├── pages/
    │   │   ├── Login.jsx
    │   │   ├── Signup.jsx
    │   │   ├── Dashboard.jsx   # Project list
    │   │   └── ProjectView.jsx # Board + Notes + Reports tabs
    │   ├── App.jsx             # Router + auth guards
    │   ├── main.jsx
    │   └── index.css
    ├── index.html
    ├── vite.config.js
    └── package.json
```

---

## Local Setup

### Prerequisites
- Python 3.10+
- Node 18+
- PostgreSQL running locally

### 1. Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/focusboard.git
cd focusboard
```

### 2. Backend setup

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Set up environment variables
cp .env.example .env
# Edit .env with your DB credentials and secret keys

# Create the PostgreSQL database
createdb focusboard

# Run migrations
flask db init
flask db migrate -m "initial"
flask db upgrade

# Start the server
flask run
# Backend runs at http://localhost:5000
```

### 3. Frontend setup

```bash
cd frontend
npm install

cp .env.example .env
# VITE_API_URL=http://localhost:5000/api

npm run dev
# Frontend runs at http://localhost:5173
```

---

## API Reference

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signup` | Create account |
| POST | `/api/auth/login` | Login, returns JWT |
| GET | `/api/auth/me` | Get current user |

### Projects
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/projects/` | List user's projects |
| POST | `/api/projects/` | Create project |
| GET | `/api/projects/:id` | Get project |
| PATCH | `/api/projects/:id` | Update project |
| DELETE | `/api/projects/:id` | Delete project |

### Tasks
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/tasks/project/:id` | List tasks |
| POST | `/api/tasks/project/:id` | Create task |
| PATCH | `/api/tasks/:id` | Update task |
| DELETE | `/api/tasks/:id` | Delete task |

### Notes
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/notes/project/:id` | List notes (optional `?task_id=`) |
| POST | `/api/notes/project/:id` | Create note |
| PATCH | `/api/notes/:id` | Update note |
| DELETE | `/api/notes/:id` | Delete note |

### Reports
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/reports/project/:id/generate` | Generate snapshot |
| GET | `/api/reports/project/:id` | List saved reports |
| DELETE | `/api/reports/:id` | Delete report |

---

## Data Models

```
User        id, name, email, password_hash
Project     id, owner_id → User, title, description
Task        id, project_id → Project, title, description, status, priority, due_date
Note        id, project_id → Project, task_id → Task (nullable), author_id → User, content
Report      id, project_id → Project, generated_by → User, content (JSON), summary_text
```

---

## Deployment

### Backend → Render or Heroku
1. Set environment variables in your hosting dashboard
2. Add `Procfile`: `web: flask run --host=0.0.0.0 --port=$PORT`
3. Set `DATABASE_URL` to your managed Postgres connection string

### Frontend → Vercel
1. Connect your GitHub repo
2. Set `VITE_API_URL` to your backend URL
3. Build command: `npm run build`, output: `dist`

---

## Rubric Checklist

- [x] 2+ relational resources: Projects, Tasks, Notes, Reports, Users
- [x] Full CRUD: Projects ✓ Tasks ✓ Notes ✓
- [x] Reports stored in SQL DB via SQLAlchemy
- [x] Structured error handling (API returns `{"error": "..."}`)
- [x] User authentication (JWT)
- [x] Clean React UI with routing and auth guards
