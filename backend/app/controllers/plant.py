from fastapi import APIRouter, HTTPException
from ..schemas import Command
from ..services.storage import transact

router = APIRouter(prefix="/api")


@router.get("/plant")
def plant():
    return transact()


@router.post("/commands")
def commands(action: Command):
    try:
        return transact(action)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
