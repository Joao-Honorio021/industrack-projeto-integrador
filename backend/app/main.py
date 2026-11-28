from contextlib import asynccontextmanager
from fastapi import FastAPI
from .controllers.plant import router
from .services.storage import initialize


@asynccontextmanager
async def lifespan(app):
    initialize()
    yield


app = FastAPI(title="IndusTrack Production", lifespan=lifespan)
app.include_router(router)
