# AI-Powered Flashcard Assessment System

An enterprise-grade, production-ready assessment system for parsing flashcards, performing speech-to-text input, and assessing conceptual answers using a high-fidelity token-sorting similarity algorithm.

---

## 🌟 Key Features
1. **Clean Architecture Separation**: Built with modular design boundaries dividing Domain Models, Infrastructure Utilities, Application Logic, and Presentation Endpoints.
2. **Safe CSV Streaming**: Accepts multipart form uploads, processing data using memory-safe streams and validating schemas with explicit HTTP error details.
3. **Smart Token-Sorting Evaluator**: Ignores punctuation, normalizes letters, sorts word sequences, and computes match ratios via `rapidfuzz` / `difflib`. Strictly requires an `85%` threshold.
4. **Resilient Speech-to-Text**: Integrates OpenAI's Whisper API with a local, offline Web Speech API browser-native fallback to guarantee 100% operation.
5. **Interactive UI/UX**: Slate-colored enterprise dark/light layout, full 3D interactive flashcard flips, transcription visualizers, keyboard accessibility (`Space` to record, `Enter` to submit), and local state tracking via Zustand.

---

## 🏗️ Architecture Design

```
/backend
├── app
│   ├── api            # Presentation Layer (FastAPI Routers & Controllers)
│   ├── core           # Application Configurations
│   ├── models         # Domain Layer (Pydantic Schema Definitions)
│   ├── services       # Application Layer (Fuzzy Similarity Logic)
│   └── utils          # Infrastructure Layer (CSV Stream Parser & Whisper STT)
├── main.py            # Global Middleware, Exception Handling, Router Mounting
└── test_backend.py    # Automated Unit Test Verification

/frontend
├── src
│   ├── app            # Next.js Pages, Styles, and Layouts
│   ├── components     # Reusable layout and status indicators
│   ├── hooks          # useAudioRecorder hook with SpeechRecognition fallback
│   ├── services       # Standard API Fetch client wrapper
│   ├── store          # Zustand state machine store
│   └── types          # TypeScript interface contracts
```

---

## 🛠️ Local Standalone Setup

### 1. Backend Server (Python 3.13)
Ensure you have Python 3.13 installed.

```bash
# Navigate to backend folder
cd backend

# Create a virtual environment
python -m venv venv
venv\Scripts\activate   # On Windows
source venv/bin/activate # On Unix/macOS

# Install dependencies
pip install -r requirements.txt

# (Optional) Export your OpenAI API Key for live Whisper transcription
set OPENAI_API_KEY=your-api-key-here # On Windows PowerShell: $env:OPENAI_API_KEY="your-key"
                                     # On Unix/macOS: export OPENAI_API_KEY="your-key"

# Start the server
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```
- The backend is available at: `http://localhost:8000`
- Interactive OpenAPI documentation (Swagger): `http://localhost:8000/docs`
- Health check endpoint: `http://localhost:8000/health`

### 2. Frontend Web Application (Next.js 14+ / React 19)
Ensure you have Node.js v20+ and npm installed.

```bash
# Navigate to frontend folder
cd frontend

# Install package dependencies
npm install

# Start local Next.js development server
npm run dev
```
- The application will open at: `http://localhost:3000`

---

## 🐳 Docker Deployment Setup
Run the entire stack in isolated Docker containers with a single command:

```bash
# Set environment variables (optional)
# Docker Compose will load your shell environment variables
docker-compose up --build
```
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:8000`

---

## 🧪 Automated Testing
Validate the system logic using the custom-built verification test suite:

```bash
# In the /backend directory
python test_backend.py
```
This runs assertions against the parsing engines, large strings, token sorts, and malformed CSV shapes, printing a diagnostic audit directly to the terminal.
