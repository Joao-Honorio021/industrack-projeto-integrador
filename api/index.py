"""Stateless ASGI companion for Vercel. Browser demo owns its own session."""

from fastapi import FastAPI, HTTPException
from backend.app.services.engine import initial

app = FastAPI(title="IndusTrack Production · Demo")


@app.get("/api/health")
def health():
    return {"mode": "demo", "storage": "sessionStorage"}


@app.get("/api/plant")
def plant():
    return initial()


@app.post("/api/commands")
def commands():
    raise HTTPException(405, "A demonstração processa comandos na sessão do navegador.")
