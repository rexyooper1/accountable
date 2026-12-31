"""Problems the API reports to the person using the app, in plain words."""


class NotFound(Exception):
    """The record isn't there. Becomes a 404."""

    def __init__(self, kind: str) -> None:
        super().__init__(f"This {kind} no longer exists")


class RuleBroken(Exception):
    """The request breaks a rule. Becomes a 400."""


class InvalidFields(Exception):
    """Some fields can't be accepted: a message for each. Becomes a 422."""

    def __init__(self, fields: dict[str, str]) -> None:
        super().__init__("Some fields need another look")
        self.fields = fields
