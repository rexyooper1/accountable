from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app import seed
from app.errors import InvalidFields, NotFound, RuleBroken
from app.routers import activities, contacts, dashboard, deals, organizations
from app.schemas import field_messages


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    seed.fill_if_new()
    yield


def create_app() -> FastAPI:
    app = FastAPI(title="Accountable", lifespan=lifespan)

    for module in (organizations, contacts, deals, activities, dashboard):
        app.include_router(module.router, prefix="/api")

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.exception_handler(NotFound)
    def not_found(_request: Request, error: NotFound) -> JSONResponse:
        return JSONResponse({"detail": str(error)}, 404)

    @app.exception_handler(RuleBroken)
    def rule_broken(_request: Request, error: RuleBroken) -> JSONResponse:
        return JSONResponse({"detail": str(error)}, 400)

    @app.exception_handler(InvalidFields)
    def invalid_fields(_request: Request, error: InvalidFields) -> JSONResponse:
        return JSONResponse({"detail": str(error), "fields": error.fields}, 422)

    @app.exception_handler(RequestValidationError)
    def invalid_request(request: Request, error: RequestValidationError) -> JSONResponse:
        return invalid_fields(request, InvalidFields(field_messages(error.errors())))

    return app


app = create_app()
