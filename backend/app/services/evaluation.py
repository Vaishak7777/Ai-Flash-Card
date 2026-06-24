import re
from collections import Counter
from typing import List, Tuple
import difflib

try:
    from rapidfuzz import fuzz
    HAS_RAPIDFUZZ = True
except ImportError:
    HAS_RAPIDFUZZ = False

class EvaluationEngine:
    """
    Engine responsible for comparing user attempts against target answers.
    Adheres to token-sorting logic and strict threshold standards.
    """
    THRESHOLD: float = 0.85

    @classmethod
    def _clean_and_tokenize(cls, text: str) -> List[str]:
        """
        Cleans text by converting to lowercase, removing punctuation,
        and splitting into individual word tokens.
        """
        # Convert to lower case
        cleaned = text.lower()
        # Remove punctuation by replacing with space
        cleaned = re.sub(r"[^\w\s]", " ", cleaned)
        # Split on whitespace and filter empty strings
        tokens = [token.strip() for token in cleaned.split() if token.strip()]
        return tokens

    @classmethod
    def evaluate(cls, user_attempt: str, target_answer: str) -> Tuple[bool, float, List[str]]:
        """
        Evaluates a user attempt against the target answer.
        
        Returns:
            Tuple of (is_correct, similarity_score, matched_tokens)
        """
        user_tokens = cls._clean_and_tokenize(user_attempt)
        target_tokens = cls._clean_and_tokenize(target_answer)

        # Handle edge cases where one or both inputs are empty
        if not user_tokens or not target_tokens:
            return False, 0.0, []

        # Token-sorting prep step to handle inverted phrasing
        sorted_user_str = " ".join(sorted(user_tokens))
        sorted_target_str = " ".join(sorted(target_tokens))

        # Calculate similarity score (normalized to 0.0 - 1.0)
        if HAS_RAPIDFUZZ:
            # rapidfuzz returns score in 0-100 range
            raw_score = fuzz.ratio(sorted_user_str, sorted_target_str)
            similarity_score = float(raw_score) / 100.0
        else:
            # difflib returns score in 0.0-1.0 range
            matcher = difflib.SequenceMatcher(None, sorted_user_str, sorted_target_str)
            similarity_score = matcher.ratio()

        # Find matching tokens in the order they appear in the target answer
        user_counter = Counter(user_tokens)
        matched_tokens = []
        for token in target_tokens:
            if user_counter[token] > 0:
                matched_tokens.append(token)
                user_counter[token] -= 1

        is_correct = similarity_score >= cls.THRESHOLD

        return is_correct, round(similarity_score, 4), matched_tokens
