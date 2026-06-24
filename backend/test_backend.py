import sys
from app.services.evaluation import EvaluationEngine
from app.utils.csv_parser import parse_flashcards_csv, CSVParseException

def run_evaluation_tests():
    print(">>> RUNNING EVALUATION ENGINE TESTS...")
    
    # Test cases: (User attempt, Target answer, expected_is_correct, min_score)
    cases = [
        # Inverted phrasing
        ("25 people", "people 25", True, 1.0),
        ("the quick brown fox", "brown quick fox the", True, 1.0),
        
        # Punctuation stripping & Case insensitivity
        ("Hello, World!", "hello world", True, 1.0),
        ("Web API (REST)", "rest web api", True, 1.0),
        
        # Partial matches
        ("Paris is capital", "capital of France is Paris", False, 0.4),
        ("Domain Name System translates names", "Domain Name System translates domain names to IP addresses", False, 0.7),
        
        # Total mismatch
        ("Apple", "Banana", False, 0.0),
    ]

    for user, target, expected_correct, min_score in cases:
        is_correct, score, matched = EvaluationEngine.evaluate(user, target)
        print(f"User: '{user}' | Target: '{target}'")
        print(f"  -> Score: {score:.4f} (Expected >= {min_score}) | Correct: {is_correct} (Expected: {expected_correct})")
        print(f"  -> Matched Tokens: {matched}")
        
        assert is_correct == expected_correct, f"Evaluation correctness mismatch! Got {is_correct}, expected {expected_correct}"
        assert score >= min_score, f"Evaluation score too low! Got {score}, expected >= {min_score}"
        
    print(">>> EVALUATION ENGINE TESTS PASSED SUCCESSFULLY!\n")


def run_csv_parser_tests():
    print(">>> RUNNING CSV PARSER TESTS...")
    
    # 1. Test Valid CSV
    valid_csv = b"question,answer\nWhat is DNS?,Domain Name System\nHow many bones?,206 bones\n"
    cards = parse_flashcards_csv(valid_csv)
    print(f"Valid CSV: Parsed {len(cards)} flashcards successfully.")
    assert len(cards) == 2
    assert cards[0].question == "What is DNS?"
    assert cards[0].answer == "Domain Name System"

    # 2. Test Case-Insensitive headers
    case_csv = b"  Question  ,  ANSWER  \nWhat is DNS?,Domain Name System\n"
    cards = parse_flashcards_csv(case_csv)
    print(f"Case Insensitive CSV Headers: Parsed successfully.")
    assert len(cards) == 1

    # 3. Test Empty CSV
    try:
        parse_flashcards_csv(b"")
        assert False, "Should have failed on empty CSV"
    except CSVParseException as e:
        print(f"Empty CSV validation check: Passed (Error message: '{e.detail}')")

    # 4. Test Missing Headers
    try:
        parse_flashcards_csv(b"question,wrong_header\nWhat is DNS?,Domain Name System\n")
        assert False, "Should have failed on missing headers"
    except CSVParseException as e:
        print(f"Missing headers check: Passed (Error message: '{e.detail}')")

    # 5. Test Malformed Row
    try:
        parse_flashcards_csv(b"question,answer\nWhat is DNS?\n")
        assert False, "Should have failed on malformed row"
    except CSVParseException as e:
        print(f"Malformed row check: Passed (Error message: '{e.detail}')")

    # 6. Test Blank Question or Answer
    try:
        parse_flashcards_csv(b"question,answer\nWhat is DNS?, \n")
        assert False, "Should have failed on blank value"
    except CSVParseException as e:
        print(f"Blank value check: Passed (Error message: '{e.detail}')")

    # 7. Test Excessively Large Cell
    giant_string = "A" * 5001
    large_csv = f"question,answer\n{giant_string},Valid Answer\n".encode("utf-8")
    try:
        parse_flashcards_csv(large_csv)
        assert False, "Should have failed on excessively large cell"
    except CSVParseException as e:
        print(f"Large cell check: Passed (Error message: '{e.detail}')")

    print(">>> CSV PARSER TESTS PASSED SUCCESSFULLY!\n")


if __name__ == "__main__":
    try:
        run_evaluation_tests()
        run_csv_parser_tests()
        print("ALL TESTS PASSED CONGRATULATIONS!")
        sys.exit(0)
    except AssertionError as ae:
        print(f"Assertion failed: {ae}")
        sys.exit(1)
    except Exception as ex:
        print(f"Test crashed with error: {ex}")
        sys.exit(1)
