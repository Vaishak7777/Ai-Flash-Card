import os
import logging
from typing import BinaryIO
from fastapi import HTTPException, status

logger = logging.getLogger("app.stt")

# Check if OpenAI is configured
OPENAI_API_KEY = os.environ.get("OPENAI_API_KEY", "")

# Initialize client only if API key is provided
openai_client = None
if OPENAI_API_KEY:
    try:
        from openai import OpenAI
        openai_client = OpenAI(api_key=OPENAI_API_KEY)
    except Exception as e:
        logger.error(f"Failed to initialize OpenAI client: {e}")

async def transcribe_audio_file(file_name: str, file_content: bytes, content_type: str) -> str:
    """
    Transcribes the uploaded audio file using OpenAI Whisper API.
    If the API is not configured, falls back to a mock transcription with instructions.
    """
    if not file_content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Empty audio file provided."
        )

    # Validate content type is audio
    if not content_type.startswith("audio/"):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Invalid file format: {content_type}. Expected audio format."
        )

    if openai_client:
        try:
            # Whisper API requires a file-like object with a name
            # We can use a tuple: (filename, file_bytes, content_type)
            response = openai_client.audio.transcriptions.create(
                model="whisper-1",
                file=(file_name, file_content, content_type)
            )
            return response.text.strip()
        except Exception as e:
            logger.error(f"OpenAI Whisper API transcription failed: {e}")
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"OpenAI Whisper transcription failed: {str(e)}"
            )
    else:
        # Fallback Mock transcription for local testing when no key is set
        logger.info("OPENAI_API_KEY is not set. Executing Whisper mock transcription fallback.")
        
        # We can extract the file size and return a simulated answer based on common flashcard evaluations
        file_size_kb = len(file_content) / 1024.0
        
        # Provide a realistic transcription string indicating simulation mode
        # In a real testing environment, this keeps the UI from crashing and returns a recognizable response
        simulated_text = (
            "This is a simulated Whisper STT transcription. "
            "Please configure the OPENAI_API_KEY environment variable on the backend to enable live speech processing."
        )
        
        return simulated_text
