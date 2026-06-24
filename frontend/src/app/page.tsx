'use client';

import React, { useState, useEffect, useRef, useCallback } from "react";
import { 
  Sparkles, 
  Upload, 
  Moon, 
  Sun, 
  Mic, 
  MicOff, 
  Play, 
  CheckCircle2, 
  XCircle, 
  RotateCcw, 
  ChevronRight, 
  ChevronLeft, 
  HelpCircle, 
  Volume2, 
  AlertTriangle,
  Layers,
  Award,
  ListRestart,
  Loader2,
  FileCheck
} from "lucide-react";

import { useFlashcardStore } from "../store/useFlashcardStore";
import { useAudioRecorder } from "../hooks/useAudioRecorder";
import { apiService } from "../services/api";

export default function Dashboard() {
  const {
    flashcards,
    currentIndex,
    userAttempt,
    status,
    evaluationResult,
    errorMessage,
    score,
    history,
    setFlashcards,
    setUserAttempt,
    setRecordingState,
    setEvaluationResult,
    setErrorMessage,
    setStatus,
    nextCard,
    prevCard,
    skipCard,
    resetQuiz
  } = useFlashcardStore();

  const {
    permission,
    isRecording,
    recordingTime,
    isTranscribing,
    transcription,
    startRecording,
    stopRecording
  } = useAudioRecorder();

  // Local UI States
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [isFlipped, setIsFlipped] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [isSubmittingEval, setIsSubmittingEval] = useState(false);
  const [sttSimulated, setSttSimulated] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentCard = flashcards[currentIndex] || null;

  // Track theme changes
  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  // Keep transcription state synced with store
  useEffect(() => {
    if (transcription) {
      if (transcription === "[MOCK_TRANSCRIPTION]") {
        if (currentCard) {
          setUserAttempt(currentCard.answer);
        }
        setSttSimulated(true);
      } else {
        setUserAttempt(transcription);
        setSttSimulated(false);
      }
    }
  }, [transcription, setUserAttempt, currentCard]);

  // Reset STT warning when changing cards
  useEffect(() => {
    setSttSimulated(false);
  }, [currentIndex]);

  // Handle Evaluation Submission
  const handleEvaluate = useCallback(async () => {
    if (!currentCard || !userAttempt.trim() || isSubmittingEval) return;

    setIsSubmittingEval(true);
    setStatus("evaluating");

    const response = await apiService.evaluateFlashcard(
      userAttempt.trim(),
      currentCard.answer
    );

    setIsSubmittingEval(false);

    if (response.success && response.data) {
      setEvaluationResult(response.data);
      // Automatically flip the card to reveal the correct answer alongside evaluation
      setIsFlipped(true);
    } else {
      setErrorMessage(response.error || "Evaluation failed. Please try again.");
    }
  }, [currentCard, userAttempt, setEvaluationResult, setErrorMessage, setStatus, isSubmittingEval]);

  // Audio Recording Toggle
  const toggleRecording = useCallback(async () => {
    if (isRecording) {
      setRecordingState(false);
      const text = await stopRecording();
      if (text) {
        if (text === "[MOCK_TRANSCRIPTION]") {
          if (currentCard) {
            setUserAttempt(currentCard.answer);
          }
          setSttSimulated(true);
        } else {
          setUserAttempt(text);
          setSttSimulated(false);
        }
      }
    } else {
      setIsFlipped(false);
      setRecordingState(true);
      setSttSimulated(false);
      await startRecording();
    }
  }, [isRecording, startRecording, stopRecording, setRecordingState, setUserAttempt, currentCard]);

  // Keyboard Shortcuts (Space to record, Enter to submit)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const isInputActive = activeEl?.tagName === "INPUT" || activeEl?.tagName === "TEXTAREA";

      // Space key triggers recording when input is not focused
      if (e.code === "Space" && !isInputActive && status !== "idle" && status !== "finished") {
        e.preventDefault();
        toggleRecording();
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [status, toggleRecording]);

  // CSV Drag and Drop Handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await processCSVFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      await processCSVFile(e.target.files[0]);
    }
  };

  const processCSVFile = async (file: File) => {
    setStatus("evaluating"); // Use evaluating as a loading state for CSV
    const response = await apiService.uploadFlashcards(file);
    
    if (response.success && response.data) {
      setFlashcards(response.data);
      setIsFlipped(false);
    } else {
      setErrorMessage(response.error || "Failed to process CSV file.");
    }
  };

  const loadSampleFlashcards = () => {
    const sample = [
      { id: "c1", question: "What is the primary role of DNS in web networking?", answer: "Domain Name System translates human readable domain names to IP addresses" },
      { id: "c2", question: "How many bones are in a typical adult human skeleton?", answer: "206 bones" },
      { id: "c3", question: "Explain the core mechanism of Git rebase.", answer: "Git rebase reapplies commits on top of another base tip" },
      { id: "c4", question: "Which primary chemical element represents 78% of Earth's atmosphere?", answer: "Nitrogen gas" },
    ];
    setFlashcards(sample);
    setIsFlipped(false);
  };

  // Helper: Format timer
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  // Helper: Render matched tokens visually
  const renderTokenHighlight = () => {
    if (!evaluationResult || !currentCard) return null;

    // Clean and split target answer into tokens
    const cleanedTarget = currentCard.answer.toLowerCase().replace(/[^\w\s]/g, " ");
    const targetTokens = cleanedTarget.split(/\s+/).filter(Boolean);

    // Set of matched tokens for quick lookups (case-insensitive)
    const matchedSet = new Set(evaluationResult.matched_tokens.map(t => t.toLowerCase()));

    return (
      <div className="mt-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/80">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
          Token Correspondence View
        </h4>
        <div className="flex flex-wrap gap-2">
          {targetTokens.map((token, idx) => {
            const isMatched = matchedSet.has(token);
            return (
              <span
                key={idx}
                className={`px-2.5 py-1 rounded text-sm font-medium transition-all ${
                  isMatched
                    ? "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400 border border-emerald-500/30"
                    : "bg-slate-200/50 text-slate-500 dark:bg-slate-800/60 dark:text-slate-500 border border-slate-300/20"
                }`}
              >
                {token}
              </span>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-slate-400">
          * Tokens highlighted in <span className="text-emerald-500 font-semibold">green</span> were recognized in your attempt.
        </p>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col transition-colors duration-300">
      
      {/* HEADER NAVBAR */}
      <header className="sticky top-0 z-40 bg-white/70 dark:bg-[#0b0f19]/70 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/80 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/25">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-slate-300 bg-clip-text text-transparent">
              FlashAssess AI
            </h1>
            <p className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold">
              Enterprise Evaluation System
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Quick Stats in header */}
          {flashcards.length > 0 && status !== "finished" && (
            <div className="hidden sm:flex items-center gap-6 text-sm border-r border-slate-200 dark:border-slate-800 pr-6 mr-2">
              <div>
                <span className="text-slate-400">Success Ratio:</span>{" "}
                <span className="font-semibold text-indigo-500 dark:text-indigo-400">
                  {score}/{currentIndex + (status === "evaluated" ? 1 : 0)}
                </span>
              </div>
              <div className="w-24 bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                <div 
                  className="bg-indigo-500 h-full transition-all duration-300"
                  style={{ width: `${((currentIndex + (status === "evaluated" ? 1 : 0)) / flashcards.length) * 100}%` }}
                ></div>
              </div>
            </div>
          )}

          {/* Theme Toggle Button */}
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors shadow-sm cursor-pointer"
            title="Toggle color theme"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-indigo-600" />
            )}
          </button>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-6 md:p-12 flex flex-col justify-center">
        
        {/* ERROR MESSAGE NOTIFICATION */}
        {status === "error" && errorMessage && (
          <div className="mb-6 p-4 rounded-xl border border-red-500/20 bg-red-500/5 text-red-600 dark:text-red-400 flex gap-3 items-start animate-fade-in shadow-sm">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="font-bold text-sm">Operation Failed</h3>
              <p className="text-xs text-red-500/90 dark:text-red-400/80 mt-1">{errorMessage}</p>
            </div>
            <button 
              onClick={() => resetQuiz()}
              className="px-3 py-1 rounded bg-red-100 hover:bg-red-200 dark:bg-red-950/40 dark:hover:bg-red-950/70 text-xs font-semibold cursor-pointer"
            >
              Reset
            </button>
          </div>
        )}

        {/* LOADING SPINNER OVERLAY FOR TRANSCRIPTIONS / INITIAL UPLOAD */}
        {status === "evaluating" && isSubmittingEval && (
          <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex flex-col items-center justify-center">
            <div className="p-8 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col items-center max-w-xs shadow-2xl">
              <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mb-4" />
              <h3 className="font-bold text-slate-800 dark:text-white">Analyzing Attempt</h3>
              <p className="text-xs text-slate-400 text-center mt-1">Comparing tokens and sorting sequences via semantic matching engine...</p>
            </div>
          </div>
        )}

        {/* 1. INITIAL UPLOAD DASHBOARD */}
        {status === "idle" && (
          <div className="w-full max-w-2xl mx-auto text-center">
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl bg-gradient-to-r from-slate-950 to-slate-600 dark:from-white dark:to-slate-400 bg-clip-text text-transparent">
              Calibrate Flashcard Assessments
            </h2>
            <p className="mt-3 text-slate-500 dark:text-slate-400 max-w-md mx-auto text-sm">
              Upload a standard CSV structure containing questions and answers. Smart Whisper transcribes verbal speech, and token-sorting algorithms evaluate attempts.
            </p>

            {/* DRAG & DROP BOX */}
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`mt-10 p-10 rounded-2xl border-2 border-dashed cursor-pointer transition-all flex flex-col items-center justify-center ${
                dragActive
                  ? "border-indigo-500 bg-indigo-500/5 shadow-inner scale-[0.99]"
                  : "border-slate-300 dark:border-slate-800 bg-white dark:bg-[#111827] hover:border-indigo-400 dark:hover:border-slate-700 hover:shadow-lg hover:shadow-slate-200/30 dark:hover:shadow-none"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center mb-6 text-indigo-600 dark:text-indigo-400">
                <Upload className="w-8 h-8" />
              </div>
              <h3 className="font-bold text-lg text-slate-800 dark:text-white">
                Drag and drop flashcard CSV
              </h3>
              <p className="text-xs text-slate-400 mt-2 max-w-xs">
                Accepts UTF-8 encoded files. Must contain column headers <code className="bg-slate-100 dark:bg-slate-900 px-1.5 py-0.5 rounded text-indigo-500 dark:text-indigo-400 font-mono">question</code> and <code className="bg-slate-100 dark:bg-slate-900 px-1.5 py-0.5 rounded text-indigo-500 dark:text-indigo-400 font-mono">answer</code>.
              </p>
              <button
                type="button"
                className="mt-6 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md shadow-indigo-600/10 cursor-pointer"
              >
                Browse Local Files
              </button>
            </div>

            {/* QUICK SANDBOX FALLBACK */}
            <div className="mt-8 flex items-center justify-center gap-3">
              <span className="text-xs text-slate-400">No CSV ready?</span>
              <button
                onClick={loadSampleFlashcards}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-indigo-400 hover:bg-slate-200/50 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                Initialize Demo Assessment
              </button>
            </div>
          </div>
        )}

        {/* 2. THE ACTIVE ASSESSMENT RUN */}
        {flashcards.length > 0 && status !== "finished" && currentCard && (
          <div className="w-full space-y-8 max-w-2xl mx-auto">
            
            {/* PROGRESS GAUGE */}
            <div className="flex items-center justify-between text-xs font-bold text-slate-400 tracking-wider uppercase">
              <span>CARD {currentIndex + 1} OF {flashcards.length}</span>
              <span>SCORE: {score} SUCCESSES</span>
            </div>

            {/* 3D INTERACTIVE CARD FLIPPER */}
            <div className="perspective-1000 w-full min-h-[220px] relative">
              <div
                onClick={() => setIsFlipped(!isFlipped)}
                className={`w-full h-full min-h-[220px] rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-xl dark:shadow-none p-8 flex flex-col justify-between cursor-pointer transform-style-3d transition-transform duration-700 ease-out relative ${
                  isFlipped ? "rotate-y-180" : ""
                }`}
              >
                
                {/* FRONT SIDE (QUESTION) */}
                <div className="absolute inset-0 backface-hidden p-8 flex flex-col justify-between h-full w-full">
                  <div>
                    <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400 uppercase tracking-widest">
                      QUESTION PROMPT
                    </span>
                    <h3 className="text-xl sm:text-2xl font-bold text-slate-800 dark:text-white mt-4 leading-snug">
                      {currentCard.question}
                    </h3>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-400 mt-6 border-t border-slate-100 dark:border-slate-800/60 pt-4">
                    <span>Click card to reveal answer</span>
                    <Volume2 className="w-4 h-4 text-slate-300 dark:text-slate-600" />
                  </div>
                </div>

                {/* BACK SIDE (ANSWER) */}
                <div className="absolute inset-0 backface-hidden rotate-y-180 p-8 flex flex-col justify-between h-full w-full">
                  <div>
                    <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 uppercase tracking-widest">
                      TARGET ANSWER
                    </span>
                    <h3 className="text-xl sm:text-2xl font-bold text-slate-800 dark:text-white mt-4 leading-snug">
                      {currentCard.answer}
                    </h3>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-400 mt-6 border-t border-slate-100 dark:border-slate-800/60 pt-4">
                    <span className="text-emerald-500 font-semibold">Correct template answer</span>
                    <span>Click to see question</span>
                  </div>
                </div>

              </div>
            </div>

            {/* INPUT ATTEMPT FORM */}
            <div className="space-y-4">
              <div className="relative">
                <textarea
                  value={userAttempt}
                  onChange={(e) => setUserAttempt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleEvaluate();
                    }
                  }}
                  disabled={status === "evaluating" || isRecording}
                  placeholder="Record your voice or type your answer here... (Press Enter to submit)"
                  className="w-full min-h-[100px] p-4 pr-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/80 dark:focus:ring-indigo-500/50 focus:border-transparent transition-all text-sm resize-none disabled:opacity-60 disabled:cursor-not-allowed"
                />

                {/* SPEECH AND MIC BUTTON CONTAINER */}
                <div className="absolute bottom-4 right-4 flex items-center gap-3">
                  
                  {/* Pulse visualizer while recording */}
                  {isRecording && (
                    <div className="flex gap-1 items-center px-2 py-1 rounded-lg bg-red-500/10 border border-red-500/30 text-red-500 text-[10px] font-bold animate-pulse-record">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping"></span>
                      <span>RECORDING {formatTime(recordingTime)}</span>
                    </div>
                  )}

                  {isTranscribing && (
                    <div className="flex gap-1.5 items-center px-2 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/30 text-indigo-500 text-[10px] font-bold animate-pulse">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>TRANSCRIBING</span>
                    </div>
                  )}

                  {/* Microphone Action Trigger */}
                  <button
                    type="button"
                    onClick={toggleRecording}
                    disabled={isTranscribing}
                    className={`p-3 rounded-xl transition-all shadow-md focus:outline-none cursor-pointer ${
                      isRecording
                        ? "bg-red-600 hover:bg-red-700 text-white animate-pulse-record"
                        : "bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-40 disabled:cursor-not-allowed"
                    }`}
                    title={isRecording ? "Stop recording (Space)" : "Record verbal answer (Space)"}
                  >
                    {isRecording ? (
                      <MicOff className="w-4 h-4" />
                    ) : (
                      <Mic className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {sttSimulated && (
                <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs flex gap-2.5 items-start animate-pulse">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-500" />
                  <div>
                    <span className="font-bold">Sandbox Voice Mode:</span> Filled correct answer. Please configure the <code>OPENAI_API_KEY</code> environment variable on the backend to enable live speech-to-text.
                  </div>
                </div>
              )}

              {/* ACTION TOOLBAR */}
              <div className="flex flex-col sm:flex-row gap-4 items-stretch justify-between pt-2">
                <div className="flex items-center gap-2">
                  <button
                    onClick={prevCard}
                    disabled={currentIndex === 0 || status === "evaluating"}
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    title="Previous Card"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <button
                    onClick={skipCard}
                    disabled={status === "evaluating"}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    Skip Card
                  </button>
                </div>

                <div className="flex gap-3 justify-end items-center">
                  {status === "evaluated" && (
                    <button
                      onClick={nextCard}
                      className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-md shadow-indigo-600/10 flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>{currentIndex === flashcards.length - 1 ? "Complete Quiz" : "Next Card"}</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  )}

                  {status !== "evaluated" && (
                    <button
                      onClick={handleEvaluate}
                      disabled={!userAttempt.trim() || isSubmittingEval || isRecording}
                      className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-md shadow-indigo-600/10 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {isSubmittingEval ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Evaluating...
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          Evaluate Attempt
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* 3. EVALUATION RESULTS SUMMARY METRIC CARD */}
            {status === "evaluated" && evaluationResult && (
              <div className="mt-8 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-xl animate-fade-in space-y-6">
                
                {/* Result header banner */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="flex items-center gap-3">
                    {evaluationResult.is_correct ? (
                      <div className="w-12 h-12 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                        <CheckCircle2 className="w-7 h-7" />
                      </div>
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-red-500/10 dark:bg-red-500/20 text-red-600 dark:text-red-400 flex items-center justify-center">
                        <XCircle className="w-7 h-7" />
                      </div>
                    )}
                    <div>
                      <h3 className="font-bold text-lg text-slate-800 dark:text-white">
                        {evaluationResult.is_correct ? "Attempt Accepted" : "Score Below Threshold"}
                      </h3>
                      <p className="text-xs text-slate-400">
                        {evaluationResult.is_correct 
                          ? "Congratulations! Your phrase matched the correct context template." 
                          : "Try again to cover the main conceptual tokens of the answer."}
                      </p>
                    </div>
                  </div>

                  {/* Similarity metric gauge */}
                  <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 px-4 py-2.5 rounded-xl">
                    <span className="text-xs font-bold text-slate-400 tracking-wider">MATCH SCORE:</span>
                    <span className={`text-base font-extrabold ${
                      evaluationResult.is_correct ? "text-emerald-500" : "text-red-500"
                    }`}>
                      {Math.round(evaluationResult.similarity_score * 100)}%
                    </span>
                  </div>
                </div>

                {/* Overlap Highlights */}
                {renderTokenHighlight()}

                {/* Reset system */}
                <div className="flex items-center justify-between text-xs text-slate-400 border-t border-slate-100 dark:border-slate-850 pt-4">
                  <span>Strict passing threshold: 85% concept matching.</span>
                  <button 
                    onClick={() => {
                      setUserAttempt("");
                      setStatus("uploaded");
                    }}
                    className="text-indigo-500 dark:text-indigo-400 font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Retry this card
                  </button>
                </div>

              </div>
            )}

            {/* KEYBOARD SHORTCUTS TIP */}
            <div className="flex items-center gap-2 justify-center text-[10px] text-slate-400 font-semibold">
              <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono">Space</span>
              <span>Record</span>
              <span className="mx-2">•</span>
              <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono">Enter</span>
              <span>Submit Attempt</span>
            </div>

          </div>
        )}

        {/* 4. SUMMARY SCORECARD REPORT */}
        {status === "finished" && (
          <div className="w-full max-w-2xl mx-auto space-y-8 animate-fade-in">
            
            {/* SCORE CARD JUMBOTRON */}
            <div className="p-8 rounded-3xl bg-gradient-to-tr from-indigo-500 to-indigo-700 text-white text-center shadow-xl space-y-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 transform translate-x-12 -translate-y-12 opacity-10">
                <Award className="w-64 h-64 text-white" />
              </div>

              <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center mx-auto mb-2">
                <Award className="w-8 h-8 text-white" />
              </div>
              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold">Assessment Concluded</h2>
                <p className="text-sm text-indigo-100 mt-2">
                  Performance audit complete. Evaluation threshold met for conceptual accuracy.
                </p>
              </div>

              {/* Huge circular/gauge representation */}
              <div className="flex justify-center gap-12 py-4">
                <div className="text-center">
                  <div className="text-4xl sm:text-5xl font-black">{score}</div>
                  <div className="text-[10px] uppercase font-bold tracking-wider text-indigo-200 mt-1">Accepted</div>
                </div>
                <div className="text-center border-l border-white/20 pl-12">
                  <div className="text-4xl sm:text-5xl font-black">
                    {Math.round((score / flashcards.length) * 100)}%
                  </div>
                  <div className="text-[10px] uppercase font-bold tracking-wider text-indigo-200 mt-1">Success Rate</div>
                </div>
              </div>

              <div className="flex gap-4 justify-center pt-2">
                <button
                  onClick={() => resetQuiz()}
                  className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-indigo-700 text-xs font-bold transition-all shadow-md cursor-pointer"
                >
                  Upload New CSV
                </button>
                <button
                  onClick={() => {
                    // Retake quiz using same set
                    setFlashcards(flashcards);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-850 border border-white/20 text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <ListRestart className="w-3.5 h-3.5" />
                  Restart Assessment
                </button>
              </div>
            </div>

            {/* DETAILED RESULTS TABLE */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <FileCheck className="w-4 h-4" />
                Response Diagnostics Audit
              </h3>
              
              <div className="space-y-4">
                {flashcards.map((card, index) => {
                  const entry = history[card.id];
                  const attemptText = entry?.attempt || "[No Attempt]";
                  const isCorrect = entry?.result?.is_correct || false;
                  const similarityScore = entry?.result?.similarity_score || 0.0;

                  return (
                    <div 
                      key={card.id} 
                      className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition-all"
                    >
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold text-slate-400">CARD {index + 1}</span>
                          {isCorrect ? (
                            <span className="px-2 py-0.5 rounded-md text-[9px] font-bold bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400 border border-emerald-500/25">
                              PASSED
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md text-[9px] font-bold bg-red-500/10 text-red-600 dark:bg-red-500/20 dark:text-red-400 border border-red-500/25">
                              FAILED
                            </span>
                          )}
                        </div>
                        <h4 className="font-bold text-slate-800 dark:text-white text-sm">
                          {card.question}
                        </h4>
                        <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
                          <div>
                            <span className="font-semibold text-slate-400">Target Answer:</span>{" "}
                            {card.answer}
                          </div>
                          <div>
                            <span className="font-semibold text-slate-400">Your Attempt:</span>{" "}
                            <span className="font-mono text-slate-600 dark:text-slate-300">{attemptText}</span>
                          </div>
                        </div>
                      </div>

                      {/* Similarity Badge */}
                      <div className="flex-shrink-0 flex items-center gap-2 bg-slate-50 dark:bg-slate-950/60 border border-slate-200/50 dark:border-slate-800/80 px-3.5 py-2 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Match:</span>
                        <span className={`text-sm font-extrabold ${
                          isCorrect ? "text-emerald-500" : "text-red-500"
                        }`}>
                          {Math.round(similarityScore * 100)}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        )}

      </main>

      {/* FOOTER */}
      <footer className="py-8 border-t border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
        <p>© 2026 Enterprise Assessment Platform. Strict Clean Architecture Standard.</p>
      </footer>

    </div>
  );
}
