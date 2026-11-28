from typing import Literal
from pydantic import BaseModel, ConfigDict, Field

State = Literal["production", "stop", "setup", "idle"]


class MachineInput(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    code: str = Field(min_length=1, max_length=24)
    name: str = Field(min_length=1, max_length=80)
    description: str = Field(default="", max_length=400)
    sector: int
    line: int


class Command(BaseModel):
    model_config = ConfigDict(extra="forbid")
    type: Literal[
        "start",
        "pause",
        "reset",
        "scenario",
        "speed",
        "transition",
        "communication",
        "save",
        "deactivate",
        "ack",
    ]
    id: int | None = None
    speed: Literal[1, 4, 12] | None = None
    state: State | None = None
    machine: MachineInput | None = None
    reason: str = Field(default="", max_length=160)
