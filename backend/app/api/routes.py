from typing import List
from fastapi import APIRouter, File, UploadFile, HTTPException, status
from app.models.schemas import (
    APIResponse, 
    Flashcard, 
    EvaluationRequest, 
    EvaluationResult
)
from app.utils.csv_parser import parse_flashcards_csv
from app.services.evaluation import EvaluationEngine
from app.utils.transcribe import transcribe_audio_file

router = APIRouter()

@router.post(
    "/flashcards/upload", 
    response_model=APIResponse[List[Flashcard]],
    summary="Upload and parse a flashcard CSV"
)
async def upload_flashcards(file: UploadFile = File(...)):
    """
    Accepts a multipart CSV file, streams it into memory, and parses it
    into a structured list of flashcards.
    """
    if not file.filename.endswith('.csv'):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Uploaded file must be a CSV file."
        )
        
    try:
        contents = await file.read()
        flashcards = parse_flashcards_csv(contents)
        return APIResponse(success=True, data=flashcards)
    except HTTPException as e:
        # Re-raise explicit HTTP exceptions (like 422 validations from csv_parser)
        raise e
    except Exception as e:
        # Catch-all for unexpected parsing failures
        return APIResponse(
            success=False, 
            error=f"An unexpected error occurred while parsing the CSV: {str(e)}"
        )

@router.post(
    "/flashcards/evaluate", 
    response_model=APIResponse[EvaluationResult],
    summary="Evaluate a user attempt against a target answer"
)
async def evaluate_flashcard(payload: EvaluationRequest):
    """
    Evaluates a user's answer attempt against the target flashcard answer
    using token-sorting and similarity ratios.
    """
    try:
        is_correct, similarity_score, matched_tokens = EvaluationEngine.evaluate(
            user_attempt=payload.user_attempt,
            target_answer=payload.target_answer
        )
        
        result = EvaluationResult(
            is_correct=is_correct,
            similarity_score=similarity_score,
            matched_tokens=matched_tokens
        )
        
        return APIResponse(success=True, data=result)
    except Exception as e:
        return APIResponse(
            success=False, 
            error=f"Evaluation failed: {str(e)}"
        )

@router.post(
    "/audio/transcribe", 
    response_model=APIResponse[str],
    summary="Transcribe audio speech to text using Whisper"
)
async def transcribe_audio(file: UploadFile = File(...)):
    """
    Transcribes audio blobs (wav or webm) into textual format using the Whisper service.
    """
    try:
        file_bytes = await file.read()
        transcription = await transcribe_audio_file(
            file_name=file.filename,
            file_content=file_bytes,
            content_type=file.content_type
        )
        return APIResponse(success=True, data=transcription)
    except HTTPException as e:
        raise e
    except Exception as e:
        return APIResponse(
            success=False,
            error=f"Audio transcription failed: {str(e)}"
        )
