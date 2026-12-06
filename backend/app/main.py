from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import models
from .db import Base, engine
from .routers import design, projects

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Plot2Home API",
    description="Conceptual residential planning, project management, cost estimates, and blueprint exports.",
    version="1.0.0",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(design.router)
app.include_router(projects.router)


@app.get("/api/health", tags=["system"])
def health():
    return {"status": "ok", "service": "Plot2Home"}
