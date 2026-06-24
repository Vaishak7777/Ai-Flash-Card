import csv
import io
import uuid
from typing import List, Dict
from fastapi import HTTPException, status
from app.models.schemas import Flashcard

MAX_CELL_LENGTH = 5000  # Character limit to prevent memory exhaustion from giant strings
MAX_ROWS = 1000         # Maximum number of flashcards to process in a single upload

class CSVParseException(HTTPException):
    def __init__(self, detail: str):
        super().__init__(
            status_code=422,
            detail=detail
        )

def parse_flashcards_csv(file_bytes: bytes) -> List[Flashcard]:
    """
    Parses a CSV file from bytes into a list of Flashcard objects.
    Validates structural schema, empty states, and string lengths.
    Raises CSVParseException if validation fails.
    """
    if not file_bytes:
        raise CSVParseException("The uploaded file is empty.")

    # Try decoding bytes as UTF-8
    try:
        content = file_bytes.decode("utf-8-sig")  # utf-8-sig handles BOM if present
    except UnicodeDecodeError:
        try:
            content = file_bytes.decode("latin-1")  # Fallback encoding
        except Exception:
            raise CSVParseException("Failed to decode CSV file. Ensure it is a valid text file.")

    # Check for empty or whitespace-only content
    if not content.strip():
        raise CSVParseException("The uploaded file contains no data or only whitespace.")

    # Stream CSV reader
    csv_file = io.StringIO(content)
    # Peek at first line to check if it's empty
    first_line = csv_file.readline()
    if not first_line.strip():
        raise CSVParseException("CSV file starts with an empty line.")
    # Reset stream pointer
    csv_file.seek(0)

    # Use standard CSV DictReader
    reader = csv.DictReader(csv_file)
    
    # Read fieldnames (headers)
    fieldnames = reader.fieldnames
    if not fieldnames:
        raise CSVParseException("CSV file does not contain a header row.")

    # Normalize header names (lowercase, stripped)
    normalized_headers = {name.lower().strip(): name for name in fieldnames if name}
    
    # Validate required columns
    has_question = "question" in normalized_headers
    has_answer = "answer" in normalized_headers

    if not has_question or not has_answer:
        available_cols = ", ".join(fieldnames)
        raise CSVParseException(
            f"Invalid CSV structure. Missing required columns. "
            f"Expected 'question' and 'answer', found: [{available_cols}]"
        )

    # Resolve exact header keys to read values correctly
    q_key = normalized_headers["question"]
    a_key = normalized_headers["answer"]

    flashcards: List[Flashcard] = []
    row_count = 0

    for row_idx, row in enumerate(reader, start=2):  # Start at line 2 for headers
        row_count += 1
        if row_count > MAX_ROWS:
            raise CSVParseException(f"CSV exceeds maximum capacity of {MAX_ROWS} rows.")

        # Check for malformed row where some values are missing or extra values exist
        # standard csv DictReader fills missing values with None
        question_val = row.get(q_key)
        answer_val = row.get(a_key)

        if question_val is None or answer_val is None:
            raise CSVParseException(
                f"Malformed row at line {row_idx}: missing value under 'question' or 'answer'."
            )

        # Sanitize and validate inputs
        question_val = question_val.strip()
        answer_val = answer_val.strip()

        if not question_val or not answer_val:
            raise CSVParseException(
                f"Validation error at line {row_idx}: 'question' and 'answer' cannot be blank."
            )

        if len(question_val) > MAX_CELL_LENGTH or len(answer_val) > MAX_CELL_LENGTH:
            raise CSVParseException(
                f"Validation error at line {row_idx}: Content exceeds safety limit of {MAX_CELL_LENGTH} characters."
            )

        # Generate a stable UUID for each flashcard
        card_id = f"card_{uuid.uuid4().hex[:8]}"
        
        flashcards.append(Flashcard(
            id=card_id,
            question=question_val,
            answer=answer_val
        ))

    if not flashcards:
        raise CSVParseException("CSV contains headers but no valid flashcard rows.")

    return flashcards
