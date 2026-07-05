/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Mic, MicOff, Play, Send, Sparkles, HelpCircle } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface VoiceInputProps {
  onAddTask: (title: string, priority: "low" | "medium" | "high" | "urgent") => void;
}

export default function VoiceInput({ onAddTask }: VoiceInputProps) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [supported, setSupported] = useState(false);
  const [suggestionText, setSuggestionText] = useState("");
  const [isSpeechSuccess, setIsSpeechSuccess] = useState(false);

  const [recognition, setRecognition] = useState<any>(null);

  useEffect(() => {
    // Check SpeechRecognition compatibility
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      setSupported(true);
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = "en-US";

      rec.onstart = () => {
        setIsListening(true);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      rec.onresult = (event: any) => {
        const resultText = event.results[0][0].transcript;
        setTranscript(resultText);
        setIsSpeechSuccess(true);
        setTimeout(() => setIsSpeechSuccess(false), 2000);
      };

      rec.onerror = (e: any) => {
        console.error("Speech Recognition Error:", e);
        setIsListening(false);
      };

      setRecognition(rec);
    }
  }, []);

  const handleStartStop = () => {
    if (!supported) return;

    if (isListening) {
      recognition.stop();
    } else {
      setTranscript("");
      recognition.start();
    }
  };

  const handleSubmit = () => {
    if (!transcript.trim()) return;

    // Smart Priority Recommendation based on keywords in voice input
    let priority: "low" | "medium" | "high" | "urgent" = "medium";
    const textLower = transcript.toLowerCase();
    if (textLower.includes("urgent") || textLower.includes("asap") || textLower.includes("emergency")) {
      priority = "urgent";
    } else if (textLower.includes("important") || textLower.includes("high") || textLower.includes("must")) {
      priority = "high";
    } else if (textLower.includes("easy") || textLower.includes("low") || textLower.includes("later")) {
      priority = "low";
    }

    onAddTask(transcript, priority);
    setTranscript("");
  };

  const insertSuggestion = (text: string) => {
    setTranscript(text);
  };

  return (
    <div id="voice-input-container" className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-3">
        <Sparkles size={16} className="text-amber-500 animate-pulse" />
        <h3 className="font-semibold text-gray-800 dark:text-gray-100 text-sm">Voice Command Quick-Add</h3>
      </div>

      <div className="flex gap-3 items-center">
        {supported ? (
          <button
            id="mic-listen-btn"
            onClick={handleStartStop}
            className={`p-3.5 rounded-full flex items-center justify-center relative transition-all ${
              isListening
                ? "bg-red-500 text-white shadow-[0_0_15px_rgba(239,68,68,0.5)] animate-pulse"
                : "bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
            }`}
            title={isListening ? "Stop Listening" : "Record Voice Task"}
          >
            {isListening ? <MicOff size={18} /> : <Mic size={18} />}
          </button>
        ) : (
          <div className="p-3 bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 rounded-xl" title="Speech recognition not supported in this browser. You can type tasks below.">
            <MicOff size={18} />
          </div>
        )}

        <div className="flex-1 relative">
          <input
            id="voice-transcript-input"
            type="text"
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder={
              isListening
                ? "Listening... Speak clearly."
                : supported
                ? "Click microphone and speak task title..."
                : "Type and enter quick task..."
            }
            className="w-full bg-gray-50 dark:bg-gray-800 border-none rounded-xl py-2.5 px-4 text-xs font-medium focus:ring-1 focus:ring-blue-500 dark:text-white"
          />
          <AnimatePresence>
            {isSpeechSuccess && (
              <motion.span
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="absolute right-3 top-2 text-[10px] bg-green-500 text-white px-2 py-0.5 rounded-md"
              >
                Transcribed!
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <button
          id="voice-submit-btn"
          onClick={handleSubmit}
          disabled={!transcript.trim()}
          className="p-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-gray-100 dark:disabled:bg-gray-800 text-white disabled:text-gray-400 transition"
        >
          <Send size={14} />
        </button>
      </div>

      {supported && (
        <div className="mt-4 pt-3 border-t border-gray-50 dark:border-gray-800">
          <p className="text-[10px] text-gray-400 dark:text-gray-500 flex items-center gap-1 mb-2 font-medium">
            <HelpCircle size={10} /> Try speaking or clicking commands:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {[
              "Finish presentation before urgent deadline",
              "Call groceries buy organic milk and bread",
              "Review work project tasks tomorrow at high priority",
            ].map((s, idx) => (
              <button
                key={idx}
                id={`voice-suggestion-${idx}`}
                onClick={() => insertSuggestion(s)}
                className="text-[10px] text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 py-1 px-2 rounded-lg transition text-left truncate max-w-[200px]"
              >
                "{s}"
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
