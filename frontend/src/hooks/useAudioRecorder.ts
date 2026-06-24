import { useState, useEffect, useRef, useCallback } from "react";
import { apiService } from "../services/api";

export type PermissionState = "granted" | "denied" | "prompt" | "unsupported";

export function useAudioRecorder() {
  const [permission, setPermission] = useState<PermissionState>("prompt");
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcription, setTranscription] = useState("");

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Web Speech API references
  const recognitionRef = useRef<any>(null);
  const nativeTranscriptRef = useRef<string>("");

  // Check microphone permissions on mount
  useEffect(() => {
    if (typeof window === "undefined" || !navigator.mediaDevices) {
      setPermission("unsupported");
      return;
    }

    // Try to query permission status
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions
        .query({ name: "microphone" as PermissionName })
        .then((permissionStatus) => {
          setPermission(permissionStatus.state as PermissionState);
          permissionStatus.onchange = () => {
            setPermission(permissionStatus.state as PermissionState);
          };
        })
        .catch(() => {
          // If query fails, default to prompt
          setPermission("prompt");
        });
    }

    // Initialize Web Speech API
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.lang = "en-US";

      recognition.onresult = (event: any) => {
        let transcript = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            transcript += event.results[i][0].transcript + " ";
          }
        }
        nativeTranscriptRef.current += transcript;
      };

      recognition.onerror = (event: any) => {
        console.warn("Web Speech API recognition error:", event.error);
      };

      recognitionRef.current = recognition;
    }
  }, []);

  // Timer logic for recording duration
  useEffect(() => {
    if (isRecording) {
      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  const startRecording = useCallback(async () => {
    if (typeof window === "undefined" || !navigator.mediaDevices) {
      alert("Audio recording is not supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setPermission("granted");
      audioChunksRef.current = [];
      nativeTranscriptRef.current = "";

      // Initialize media recorder
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/ogg",
      });

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start(250); // Slice size in ms
      setIsRecording(true);
      setRecordingTime(0);
      setTranscription("");

      // Start native browser speech recognition if supported
      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
        } catch (e) {
          console.warn("SpeechRecognition already started:", e);
        }
      }
    } catch (error: any) {
      console.error("Error accessing microphone:", error);
      if (error.name === "NotAllowedError" || error.name === "PermissionDeniedError") {
        setPermission("denied");
      }
      alert("Could not access your microphone. Please check permissions.");
    }
  }, []);

  const stopRecording = useCallback(async (): Promise<string> => {
    return new Promise((resolve) => {
      if (!mediaRecorderRef.current || !isRecording) {
        resolve("");
        return;
      }

      mediaRecorderRef.current.onstop = async () => {
        // Stop microphone stream tracks to release device
        if (mediaRecorderRef.current && mediaRecorderRef.current.stream) {
          mediaRecorderRef.current.stream.getTracks().forEach((track) => track.stop());
        }

        setIsRecording(false);
        setIsTranscribing(true);

        // Compile recorded chunks into a single Blob
        const audioBlob = new Blob(audioChunksRef.current, {
          type: mediaRecorderRef.current.mimeType,
        });

        // Trigger STT via backend Whisper
        const response = await apiService.transcribeAudio(audioBlob);

        let finalTranscript = "";

        if (response.success && response.data) {
          // If backend returns the simulation notice, try to fall back to browser-native transcription
          const isMockNotice = response.data.includes("simulated Whisper STT");
          const nativeText = nativeTranscriptRef.current.trim();
          
          if (isMockNotice) {
            if (nativeText) {
              console.log("Whisper API is mocked. Falling back to native browser speech transcript:", nativeText);
              finalTranscript = nativeText;
            } else {
              // Return sentinel so UI can present a sandbox mock answer + notice
              finalTranscript = "[MOCK_TRANSCRIPTION]";
            }
          } else {
            finalTranscript = response.data;
          }
        } else {
          // If backend STT call failed completely, attempt browser-native Web Speech fallback
          console.warn("Backend transcription failed. Checking native speech fallback...");
          const nativeText = nativeTranscriptRef.current.trim();
          if (nativeText) {
            finalTranscript = nativeText;
          } else {
            finalTranscript = `Error: ${response.error || "Transcription failed"} (no offline transcript captured).`;
          }
        }

        setTranscription(finalTranscript);
        setIsTranscribing(false);
        resolve(finalTranscript);
      };

      // Stop native speech recognition
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          console.warn("Error stopping SpeechRecognition:", e);
        }
      }

      mediaRecorderRef.current.stop();
    });
  }, [isRecording]);

  return {
    permission,
    isRecording,
    recordingTime,
    isTranscribing,
    transcription,
    startRecording,
    stopRecording,
  };
}
