import logging
from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.api.routes import router as api_router

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("app.main")

app = FastAPI(
    title="AI-Powered Flashcard Assessment System",
    description="Enterprise-grade flashcard parser, STT transcription, and smart similarity evaluator.",
    version="1.0.0"
)

# CORS configuration - Allow all origins for local development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API Router
app.include_router(api_router, prefix="/api/v1")

# --- GLOBAL ERROR HANDLERS ---

@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    """
    Standardizes HTTP exceptions (e.g. 404, 403, 400) into the standard response format.
    """
    logger.warning(f"HTTP exception: status={exc.status_code} detail={exc.detail}")
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "data": None,
            "error": exc.detail
        }
    )

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """
    Standardizes schema validation exceptions (422 Unprocessable Entity) into the response format.
    """
    errors = exc.errors()
    # Format a human-readable list of validation errors
    formatted_errors = []
    for error in errors:
        loc = " -> ".join(str(l) for l in error.get("loc", []))
        msg = error.get("msg", "Unknown validation error")
        formatted_errors.append(f"[{loc}]: {msg}")
    
    error_summary = "Validation errors: " + " | ".join(formatted_errors)
    logger.warning(f"Validation error: {error_summary}")
    
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "success": False,
            "data": None,
            "error": error_summary
        }
    )

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """
    Catch-all exception handler to prevent raw stack traces from leaking to the presentation layer.
    """
    logger.error(f"Unhandled exception encountered: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "success": False,
            "data": None,
            "error": "An unexpected error occurred. Please contact the administrator."
        }
    )

@app.get("/health", summary="Health check endpoint")
async def health_check():
    return {"status": "healthy"}
