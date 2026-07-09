# AI-First CRM – HCP Module (Log Interaction Screen)

An AI-powered Customer Relationship Management (CRM) system designed for Pharmaceutical Sales Representatives to efficiently log and manage Healthcare Professional (HCP) interactions.

This project was developed as part of the **AI-First CRM HCP Module Technical Assignment**.

---

## Author
* **Raunak Srivastava**
* B.Tech Computer Science & Engineering
* SRM Institute of Science & Technology

---

## Features

### Manual Interaction Logging
- Create HCP interaction records using a structured form.
- Capture:
  - HCP Name
  - Hospital / Clinic
  - Specialization
  - Interaction Type
  - Date & Time
  - Attendees
  - Topics Discussed (supporting voice note narration simulation)
  - Materials Shared (PDF brochures) & Samples Distributed
  - Observed/Inferred HCP Sentiment radio selectors (Positive, Neutral, Negative)
  - Outcomes & Follow-up Actions
  - AI Suggested Follow-up click triggers (appends suggestions directly into form fields)

### AI Conversation Logging (Auto Fill Form)
- Describe the meeting naturally in the AI Assistant (e.g. *"Today I visited Dr. Amit Sharma at Apollo Hospital. We discussed CardioPlus..."*).
- The text is dispatched to the backend extraction endpoint.
- **2-Second Blue Glow Highlight**: Newly auto-filled fields are highlighted with a light blue glow ring (`ring-4 ring-blue-300`) for exactly 2 seconds.
- **AI Confidence Score Badge**: Computes and displays a visual confidence score (e.g. `96%`).
- **Action Control Bar**:
  - `✔ Accept & Save`: Direct one-click commit to database.
  - `✏ Edit Details`: Sets focus to the first form input and scrolls it into view.
  - `↺ Extract Again`: Re-runs extraction from the last description.

### Interaction History
- View all saved interactions dynamically from the database.
- Filter and search by Doctor name.
- Filter and search by Hospital name.
- Modals for viewing raw notes/details, editing existing interactions, and deleting logs.

### AI Features
- Automatic entity extraction
- Meeting summarization
- Sentiment detection
- Follow-up recommendations
- AI Confidence Score
- Structured JSON extraction

---

## 🛠️ Technology Stack

- **Frontend**: React 19, Vite, Redux Toolkit (global UI state, logs history), Tailwind CSS v4 (SaaS theme), Lucide Icons, Axios.
- **Backend**: Python 3.12, FastAPI, SQLAlchemy ORM, Pydantic v2.
- **AI Framework**: LangGraph, LangChain, Groq Cloud API.
- **Models**:
  - `llama-3.3-70b-versatile` (Primary model used for entity extractions, replacing the decommissioned `gemma2-9b-it`).
  - `llama-3.1-8b-instant` (Secondary conversational model).
- **Database**: PostgreSQL (with dynamic failover to local SQLite file `hcp_interactions.db` for instant development runs).

---

## 📁 Folder Structure

```text
AI-CRM-HCP/
│
├── backend/
│   ├── app/
│   │   ├── config/          # Environment & settings configurations
│   │   ├── database/        # SQLAlchemy engine and connection logic (connection.py)
│   │   ├── langgraph/       # StateGraph workflow nodes and routing (graph.py)
│   │   ├── models/          # SQLAlchemy Database Models (interaction.py)
│   │   ├── routers/         # API REST Endpoints (interactions, chat, agent, health)
│   │   ├── schemas/         # Pydantic schemas (ExtractionResult, ChatRequest)
│   │   ├── services/        # LLM Services (Groq connections, Fallbacks)
│   │   ├── tools/           # The 5 LangGraph agent tools
│   │   └── main.py          # FastAPI application initialization
│   ├── .env                 # API Credentials (local gitignored file)
│   └── requirements.txt     # Python requirements
│
├── frontend/
│   ├── src/
│   │   ├── components/      # UI components (Sidebar, Navbar, Toasts, Skeletons)
│   │   ├── layouts/         # SaaS dashboard layout wrapper
│   │   ├── pages/           # Pages (Dashboard, Log, History, AI Agent, Settings)
│   │   ├── redux/           # Redux Toolkit Slices (ui, chat, history)
│   │   ├── services/        # Axios connection wrappers
│   │   └── index.css        # Tailwind CSS v4 custom theme tokens
│   ├── package.json         # React dev dependencies
│   └── vite.config.ts       # Vite + Tailwind compiler plugins config
│
├── package.json             # Root-level orchestration (concurrent runner)
└── README.md                # Project documentation
```

---

## ⚙️ Configuration & Credentials

Create a `.env` file inside the `backend/` directory:
```env
GROQ_API_KEY=gsk_your_key_here
DATABASE_URL=postgresql://username:password@localhost:5432/dbname
```
*Note: If `DATABASE_URL` is omitted or PostgreSQL is offline, the backend automatically establishes a local SQLite database (`sqlite:///./hcp_interactions.db`) ensuring the project is runnable out-of-the-box.*

---

## 🏃 Installation & Running the Project

### 1. One-Step Installation
From the root workspace directory, run:
```bash
npm run install:all
```
This automatically installs the Vite React frontend node modules and runs `pip install -r backend/requirements.txt`.

### 2. Launch Development Servers
Start both backend (FastAPI on port 8000) and frontend (Vite React on port 5173) concurrently:
```bash
npm run dev
```

### 3. Verify Applications
- **Web Portal**: Open [http://localhost:5173/](http://localhost:5173/)
- **Swagger Docs**: Open [http://localhost:8000/docs](http://localhost:8000/docs)

---

## 🔗 API Endpoints

### Interaction REST APIs
```text
POST   /api/interactions      - Save a new interaction
GET    /api/interactions      - Retrieve saved interactions
PUT    /api/interactions/{id} - Edit an interaction
DELETE /api/interactions/{id} - Delete an interaction
```

### AI & Agentic APIs
```text
POST   /api/chat              - Extract structured details from raw dialogue text
POST   /api/agent             - Converse with LangGraph StateGraph agent loop
GET    /api/followups         - Fetch upcoming recommended follow-ups
GET    /api/insights/{doctor} - Fetch aggregated HCP profile insights
```

---

## 🧠 LangGraph Tool Specifications

The LangGraph Agent manages interactions using a stateful routing graph and has access to five custom tools:
1. **`log_interaction_tool`**: Triggers LLM entity extraction from conversation text and commits the structured record into the database.
2. **`edit_interaction_tool`**: Updates fields (e.g. follow-up target date, discussed products, outcomes, sentiment) of an existing database record.
3. **`search_interactions_tool`**: Searches historical database records using doctor name, hospital, discussed products, or dates.
4. **`generate_followups_tool`**: Queries approaching/overdue follow-ups, prioritizes tasks (Critical, High, Medium, Low), and generates task logs.
5. **`doctor_insights_tool`**: Aggregates all interactions for a given physician, charting sentiment trends, product frequency count, common objections, and recommending the next best relationship touchpoint.

---

## 🔮 Future Improvements
- Authentication & Multi-user Support
- Role-based Access Control
- Full Voice-to-Text Integration
- Calendar Integration (Google / Outlook Calendar)
- Automated Email Follow-ups
- Advanced Analytics Dashboard
- Deployment with Docker
