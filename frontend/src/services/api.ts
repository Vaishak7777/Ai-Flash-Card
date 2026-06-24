import { APIResponse, Flashcard, EvaluationResult } from "../types";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

/**
 * Custom error wrapper for network requests.
 */
class ApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * Safe fetch wrapper that always returns a standard APIResponse.
 */
async function safeFetch<T>(
  url: string,
  options?: RequestInit
): Promise<APIResponse<T>> {
  try {
    const response = await fetch(url, options);
    
    // Parse response body as JSON
    let body: APIResponse<T>;
    try {
      body = await response.json();
    } catch {
      throw new ApiError(`HTTP Error ${response.status}: Failed to parse JSON response.`);
    }

    if (!response.ok) {
      return {
        success: false,
        error: body.error || `Request failed with status code ${response.status}`,
      };
    }

    return body;
  } catch (error: any) {
    console.error("API Call error:", error);
    return {
      success: false,
      error: error.message || "Network request failed. Please ensure the backend server is running.",
    };
  }
}

export const apiService = {
  /**
   * Uploads a multipart CSV containing flashcards.
   */
  async uploadFlashcards(file: File): Promise<APIResponse<Flashcard[]>> {
    const formData = new FormData();
    formData.append("file", file);

    return safeFetch<Flashcard[]>(`${BASE_URL}/flashcards/upload`, {
      method: "POST",
      body: formData,
    });
  },

  /**
   * Evaluates a user attempt against the target flashcard answer.
   */
  async evaluateFlashcard(
    userAttempt: string,
    targetAnswer: string
  ): Promise<APIResponse<EvaluationResult>> {
    return safeFetch<EvaluationResult>(`${BASE_URL}/flashcards/evaluate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        user_attempt: userAttempt,
        target_answer: targetAnswer,
      }),
    });
  },

  /**
   * Uploads an audio blob (wav/webm) to transcribe text.
   */
  async transcribeAudio(audioBlob: Blob): Promise<APIResponse<string>> {
    const formData = new FormData();
    // We name the file input matching fastapi expects, using standard filename and content type
    const file = new File([audioBlob], "recording.webm", { type: audioBlob.type || "audio/webm" });
    formData.append("file", file);

    return safeFetch<string>(`${BASE_URL}/audio/transcribe`, {
      method: "POST",
      body: formData,
    });
  },
};
