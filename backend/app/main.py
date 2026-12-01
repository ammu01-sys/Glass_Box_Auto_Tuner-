import os
import sys

os.environ.setdefault("MPLCONFIGDIR", os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data")))

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.db.init_db import init_db
from app.routers import upload, preprocess, eda, train, tune, explain, export, session, auth, support


init_db()


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield


app = FastAPI(title="Glass Box Auto-Tuner & EDA Engine", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(upload.router)
app.include_router(preprocess.router)
app.include_router(eda.router)
app.include_router(train.router)
app.include_router(tune.router)
app.include_router(explain.router)
app.include_router(export.router)
app.include_router(session.router)
app.include_router(auth.router)
app.include_router(support.router)


@app.get("/health")
def health():
    return {"status": "ok", "version": "1.0.0"}