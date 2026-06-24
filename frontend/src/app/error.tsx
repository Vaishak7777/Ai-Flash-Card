'use client';

import { useEffect } from "react";
import { AlertCircle, RotateCcw, Home } from "lucide-react";

interface ErrorBoundaryProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function Error({ error, reset }: ErrorBoundaryProps) {
  useEffect(() => {
    // Log the error to an analytics or reporting service
    console.error("Global UI crash caught by Next.js Error Boundary:", error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-6 py-12 text-center">
      <div className="flex items-center justify-center w-16 h-16 rounded-full bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400 mb-6">
        <AlertCircle className="w-8 h-8" />
      </div>

      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl text-slate-900 dark:text-white">
        System Exception Encountered
      </h1>

      <p className="mt-4 text-base max-w-md mx-auto text-slate-500 dark:text-slate-400">
        A presentation-layer error occurred that caused the interface to halt. 
        Your progress has been serialized in memory, and you can attempt recovery.
      </p>

      {error.message && (
        <div className="mt-6 p-4 rounded-lg bg-slate-100 dark:bg-slate-900 text-left border border-slate-200 dark:border-slate-800 max-w-lg w-full font-mono text-xs overflow-auto max-h-48 text-slate-700 dark:text-slate-300">
          <span className="font-bold text-red-500">Error:</span> {error.message}
          {error.digest && (
            <div className="mt-2 text-[10px] text-slate-400">Digest: {error.digest}</div>
          )}
        </div>
      )}

      <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
        <button
          onClick={() => reset()}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-md shadow-indigo-600/10 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-950 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Attempt Interface Recovery
        </button>

        <button
          onClick={() => {
            if (typeof window !== "undefined") {
              window.location.href = "/";
            }
          }}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-slate-500 cursor-pointer"
        >
          <Home className="w-4 h-4" />
          Return to Dashboard
        </button>
      </div>
    </div>
  );
}
