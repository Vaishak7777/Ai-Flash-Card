export interface APIResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface Flashcard {
  id: string;
  question: string;
  answer: string;
}

export interface EvaluationRequest {
  user_attempt: string;
  target_answer: string;
}

export interface EvaluationResult {
  is_correct: boolean;
  similarity_score: number;
  matched_tokens: string[];
}
