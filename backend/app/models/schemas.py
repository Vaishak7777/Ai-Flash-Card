from typing import Generic, TypeVar, Optional, List
from pydantic import BaseModel, Field

T = TypeVar('T')

class APIResponse(BaseModel, Generic[T]):
    """Standardized global API response envelope."""
    success: bool
    data: Optional[T] = None
    error: Optional[str] = None

class Flashcard(BaseModel):
    """Domain model representing a flashcard."""
    id: str = Field(..., description="Unique identifier for the flashcard")
    question: str = Field(..., description="The flashcard question prompt")
    answer: str = Field(..., description="The correct answer to the question")

class EvaluationRequest(BaseModel):
    """Input payload for comparing a user's attempt with the target answer."""
    user_attempt: str = Field(..., description="The text submitted by the user")
    target_answer: str = Field(..., description="The correct answer against which to evaluate")

class EvaluationResult(BaseModel):
    """Output payload of the smart evaluation engine."""
    is_correct: bool = Field(..., description="Whether the attempt meets the passing threshold")
    similarity_score: float = Field(..., description="The calculated match score between 0.0 and 1.0")
    matched_tokens: List[str] = Field(..., description="List of normalized tokens that successfully matched")
