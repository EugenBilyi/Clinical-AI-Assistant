from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError

from clinical_ai.api.auth import router as auth_router
from clinical_ai.api.audit import router as audit_router
from clinical_ai.api.clinical import router as clinical_router
from clinical_ai.api.appointments import router as appointments_router
from clinical_ai.api.health import router as health_router
from clinical_ai.api.patients import router as patients_router
from clinical_ai.api.users import router as users_router
from clinical_ai.core.errors import AppError
from clinical_ai.schemas.common import ErrorResponse

app = FastAPI(title="Clinical NIS API")
app.include_router(health_router)
app.include_router(auth_router)
app.include_router(audit_router)
app.include_router(users_router)
app.include_router(patients_router)
app.include_router(appointments_router)
app.include_router(clinical_router)


@app.exception_handler(AppError)
async def app_error_handler(
    _request: Request,
    error: AppError,
) -> JSONResponse:
    body = ErrorResponse(code=error.code, message=error.message)
    return JSONResponse(
        status_code=error.status_code,
        content=body.model_dump(),
    )


@app.exception_handler(IntegrityError)
async def integrity_error_handler(
    _request: Request,
    _error: IntegrityError,
) -> JSONResponse:
    body = ErrorResponse(
        code="conflict",
        message="The request conflicts with existing data",
    )
    return JSONResponse(status_code=409, content=body.model_dump())

