# Plot2Home

Plot2Home is a local-first home-concept design studio. Enter rectangular plot dimensions and setbacks, generate a deterministic room layout, edit room geometry, inspect the plan in 2D and 3D, save/duplicate projects, estimate early-stage costs, and export a PDF.

> **Important:** Plot2Home produces conceptual layouts, not construction-ready or code-verified architectural/structural drawings. The room planner is intentionally simple; it does not yet resolve circulation, structural systems, site orientation/climate, services, or local building regulations. Review designs with appropriately qualified local professionals.

## Requirements

- Windows 11
- Python 3.11+ (3.12 recommended)
- Node.js 20+
- VS Code (optional)

No hosted account, database service, API key, or external LLM is required. Rule-based recommendations are enabled by default.

## Run locally (PowerShell)

Open two terminals in the project folder.

### 1. Start the API

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r backend\requirements.txt
python -m uvicorn app.main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
```

If PowerShell blocks activation, use `.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt`, then run Uvicorn through `.\.venv\Scripts\python.exe -m uvicorn ...`.

The API is at <http://127.0.0.1:8000>; interactive documentation is at <http://127.0.0.1:8000/docs>. By default, SQLite is created at `backend\data\plot2home.db`. Set `PLOT2HOME_DATABASE_URL` to use another SQLAlchemy database URL. The Vite development server proxies `/api` requests to this local API, so the browser does not need to access the API port directly.

### 2. Start the frontend

```powershell
Set-Location frontend
npm install
npm run dev
```

Open <http://127.0.0.1:5173>. To point the frontend to another API origin, create `frontend\.env.local` with `VITE_API_URL=http://127.0.0.1:8000` (then restart Vite).

## Tests and production build

From the project root:

```powershell
.\.venv\Scripts\python.exe -m pytest backend\tests -q
Set-Location frontend
npm run build
```

## Included workflows

- Calculate setback-adjusted buildable dimensions and area, including feet/metres conversion.
- Generate a deterministic, boundary-checked room grid and reject plans that cannot fit minimum room dimensions.
- Cycle through alternative grid arrangements; saved alternatives are revalidated and recalculate the estimate.
- Create, list, update, duplicate, delete, and reopen SQLite-backed projects.
- Edit room position and dimensions with server-side containment/overlap validation.
- Move and quarter-turn starter furniture with server-side room-boundary and collision validation.
- View room labels, dimensions, symbolic doors/windows, and default furniture in a zoomable SVG blueprint.
- Inspect an architectural cutaway with glazed facades, terraces, a flat roof, site planting, floor visibility, room selection, and orbit/pan/zoom in a Three.js viewer.
- Change cost rates and recalculate preliminary area, wall, finish, concrete, and masonry allowances.
- Export a report PDF containing plot/configuration details, a 2D plan, dimensions, and cost summary.

## Architecture

- `frontend/`: React/Vite UI, SVG blueprint, Three.js / React Three Fiber model.
- `backend/app/`: FastAPI endpoints, Pydantic validation, SQLAlchemy models and geometry/cost/PDF services.
- `backend/tests/`: focused geometry, calculation, and API workflow tests.
- `exports/`: export delivery notes; generated PDFs are streamed to the browser.
- `documentation/`: design notes and known limitations.

Coordinates used by the planner, editor API, and 3D model are metres. Plot input and displayed area follow the selected unit. The database is local to this machine unless explicitly configured otherwise.
