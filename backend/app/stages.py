"""The six stages of a deal, in order, and what each one means."""

from typing import Literal, get_args

Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]

STAGES: tuple[Stage, ...] = get_args(Stage)
OPEN_STAGES: tuple[Stage, ...] = STAGES[:4]
# The stages a sale passes through on its way to being won. Lost isn't one of them.
FUNNEL_STAGES: tuple[Stage, ...] = STAGES[:5]

USUAL_PROBABILITY: dict[Stage, int] = {
    "new": 10,
    "qualified": 25,
    "proposal": 50,
    "negotiation": 75,
    "won": 100,
    "lost": 0,
}


def label(stage: Stage) -> str:
    return stage.capitalize()


def move_text(before: Stage, after: Stage) -> str:
    """What a stage-change entry says."""
    return f"Moved from {label(before)} to {label(after)}"


def is_open(stage: Stage) -> bool:
    return stage in OPEN_STAGES
