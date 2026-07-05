/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { Timer, Play, Pause, RotateCcw, Coffee, Bell, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface PomodoroTimerProps {
  token: string | null;
  onXpAwarded: (xp: number, levelUp: boolean, newLevel: number, achievements: any[]) => void;
  activeTaskId?: string;
  activeTaskTitle?: string;
}

export default function PomodoroTimer({ token, onXpAwarded, activeTaskId, activeTaskTitle }: PomodoroTimerProps) {
  const [mode, setMode] = useState<"focus" | "shortBreak" | "longBreak">("focus");
  const [timeLeft, setTimeLeft] = useState(25 * 60); // 25 minutes default
  const [isRunning, setIsRunning] = useState(false);
  const [showXPNotification, setShowXPNotification] = useState(false);
  const [sessionsCompleted, setSessionsCompleted] = useState(0);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const modeConfig = {
    focus: { name: "Focus Time", duration: 25 * 60, color: "text-red-500 bg-red-50 dark:bg-red-950/20" },
    shortBreak: { name: "Short Break", duration: 5 * 60, color: "text-green-500 bg-green-50 dark:bg-green-950/20" },
    longBreak: { name: "Long Break", duration: 15 * 60, color: "text-blue-500 bg-blue-50 dark:bg-blue-950/20" },
  };

  useEffect(() => {
    setTimeLeft(modeConfig[mode].duration);
    setIsRunning(false);
  }, [mode]);

  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            handleTimerExpiry();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, timeLeft, mode]);

  // Synthesize bell audio using Web Audio API (extremely robust, 100% offline-friendly, no external files)
  const playBellSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(880, audioCtx.currentTime); // High-pitched bell A5
      osc.frequency.exponentialRampToValueAtTime(440, audioCtx.currentTime + 1.2); // Ramp down to A4

      gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 1.5); // Fade out

      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      osc.start();
      osc.stop(audioCtx.currentTime + 1.6);
    } catch (e) {
      console.warn("AudioContext not supported or blocked by browser autoplays.", e);
    }
  };

  const handleTimerExpiry = async () => {
    setIsRunning(false);
    playBellSound();

    if (mode === "focus") {
      setSessionsCompleted((prev) => prev + 1);
      // Award XP for completing Focus Session
      if (token) {
        try {
          const res = await fetch("/api/pomodoro", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              durationMinutes: 25,
              taskId: activeTaskId,
            }),
          });
          const data = await res.json();
          if (data.success) {
            onXpAwarded(data.xpAwarded, data.levelUp, data.newLevel, data.unlockedAchievements || []);
            setShowXPNotification(true);
            setTimeout(() => setShowXPNotification(false), 4000);
          }
        } catch (err) {
          console.error("Failed to post pomodoro completion:", err);
        }
      }
      // Auto-switch to appropriate break
      if ((sessionsCompleted + 1) % 4 === 0) {
        setMode("longBreak");
      } else {
        setMode("shortBreak");
      }
    } else {
      setMode("focus");
    }
  };

  const toggleTimer = () => {
    setIsRunning(!isRunning);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeft(modeConfig[mode].duration);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const progressPercentage = ((modeConfig[mode].duration - timeLeft) / modeConfig[mode].duration) * 100;

  return (
    <div id="pomodoro-timer-card" className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm relative overflow-hidden">
      {/* XP Floating Notification */}
      <AnimatePresence>
        {showXPNotification && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="absolute top-3 right-3 bg-amber-500 text-white text-xs font-semibold py-1 px-2.5 rounded-full flex items-center gap-1 shadow-md z-10"
          >
            <Sparkles size={12} className="animate-pulse" />
            <span>+25 Focus XP!</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Timer className="text-gray-500 dark:text-gray-400" size={18} />
          <h3 className="font-semibold text-gray-800 dark:text-gray-100">Focus Hub</h3>
        </div>
        <div className="text-xs text-gray-400 dark:text-gray-500">
          Completed: <span className="font-semibold text-gray-700 dark:text-gray-300">{sessionsCompleted}</span>
        </div>
      </div>

      {/* Mode Selectors */}
      <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl mb-6">
        {(["focus", "shortBreak", "longBreak"] as const).map((m) => (
          <button
            key={m}
            id={`pomo-btn-${m}`}
            onClick={() => setMode(m)}
            className={`flex-1 text-xs py-1.5 font-medium rounded-lg transition-all ${
              mode === m
                ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm"
                : "text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
            }`}
          >
            {m === "focus" ? "Focus" : m === "shortBreak" ? "Short Break" : "Long Break"}
          </button>
        ))}
      </div>

      {/* Timer Circle/Progress Display */}
      <div className="flex flex-col items-center justify-center my-4">
        <div className="relative w-44 h-44 flex items-center justify-center">
          {/* SVG Progress Circle */}
          <svg className="absolute w-full h-full transform -rotate-90">
            <circle
              cx="88"
              cy="88"
              r="80"
              className="stroke-gray-100 dark:stroke-gray-800 fill-none"
              strokeWidth="6"
            />
            <motion.circle
              cx="88"
              cy="88"
              r="80"
              className={`fill-none ${
                mode === "focus"
                  ? "stroke-red-500"
                  : mode === "shortBreak"
                  ? "stroke-green-500"
                  : "stroke-blue-500"
              }`}
              strokeWidth="6"
              strokeDasharray={2 * Math.PI * 80}
              animate={{
                strokeDashoffset: (2 * Math.PI * 80) * (1 - progressPercentage / 100),
              }}
              transition={{ duration: 0.5, ease: "linear" }}
              strokeLinecap="round"
            />
          </svg>

          {/* Time Center */}
          <div className="flex flex-col items-center justify-center text-center z-10">
            <span className="text-3xl font-bold tracking-tight font-mono text-gray-900 dark:text-white">
              {formatTime(timeLeft)}
            </span>
            <span className={`text-xs font-semibold px-2 py-0.5 mt-1 rounded-full ${modeConfig[mode].color}`}>
              {modeConfig[mode].name}
            </span>
          </div>
        </div>
      </div>

      {/* Task Attachment Info */}
      {mode === "focus" && activeTaskTitle && (
        <div className="mt-3 text-center px-4 mb-4">
          <p className="text-xs text-gray-400 dark:text-gray-500">Currently Focusing On</p>
          <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 truncate mt-0.5">
            🎯 {activeTaskTitle}
          </p>
        </div>
      )}

      {/* Action Controls */}
      <div className="flex items-center justify-center gap-3 mt-4">
        <button
          id="pomo-reset-btn"
          onClick={resetTimer}
          className="p-2.5 rounded-full border border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 transition"
          title="Reset Timer"
        >
          <RotateCcw size={16} />
        </button>

        <button
          id="pomo-play-btn"
          onClick={toggleTimer}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-semibold shadow-sm transition-all text-white ${
            isRunning
              ? "bg-gray-800 dark:bg-gray-700 hover:bg-gray-900 dark:hover:bg-gray-600"
              : mode === "focus"
              ? "bg-red-500 hover:bg-red-600"
              : mode === "shortBreak"
              ? "bg-green-500 hover:bg-green-600"
              : "bg-blue-500 hover:bg-blue-600"
          }`}
        >
          {isRunning ? (
            <>
              <Pause size={16} fill="currentColor" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play size={16} fill="currentColor" />
              <span>Start</span>
            </>
          )}
        </button>

        <button
          id="pomo-skip-btn"
          onClick={handleTimerExpiry}
          className="p-2.5 rounded-full border border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 transition"
          title="Skip/Trigger session end"
        >
          <Coffee size={16} />
        </button>
      </div>
    </div>
  );
}
