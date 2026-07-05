/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { HelpCircle, Keyboard, MessageSquare, Flame, Sparkles, Zap, Clock } from "lucide-react";

export default function HelpView() {
  const hotkeys = [
    { keys: ["N"], desc: "Create new task" },
    { keys: ["S"], desc: "Search tasks" },
    { keys: ["P"], desc: "Toggle Pomodoro Timer" },
    { keys: ["Esc"], desc: "Close Modal or active overlay" },
  ];

  const faqs = [
    {
      q: "How does the Gamification & Level system work?",
      a: "Every time you complete a task or finish a Pomodoro focus cycle, you receive Experience Points (XP). Once you reach specific milestones, your account levels up! Keeping streaks active (completing at least 1 task daily) provides streak modifiers.",
    },
    {
      q: "How do I use the smart Gemini AI task optimization?",
      a: "When creating or editing a task, look for the 'Gemini Task Optimization' card in the form. Clicking 'Sub-Tasks Breakdown' analyzes your task title to break it into granular, action-checklist steps. 'Priority Recommendation' estimates focus times and recommends a priority based on the context.",
    },
    {
      q: "Can I upload file attachments to tasks?",
      a: "Yes! The system supports uploading attachments up to 8MB (such as design briefs, images, code zip logs, or manuals) directly to the task. They are saved securely in your profile database, and you can view previews of image files directly from the task detail modal.",
    },
    {
      q: "Is there offline support?",
      a: "Yes. All changes are stored locally in state and sync with the database. If you lose network connection, the application continues to run, allowing you to focus on tasks or complete Pomodoros.",
    },
  ];

  return (
    <div id="help-view-container" className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-extrabold tracking-tight text-gray-900 dark:text-white flex items-center gap-2">
          <HelpCircle className="text-blue-500" size={20} />
          <span>Productivity & Help Documentation</span>
        </h2>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Get tutorials, keyboard maps, and guidelines on how to scale your focus sessions.</p>
      </div>

      {/* Grid: Tutorials & Shortcuts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Hotkeys Panel */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-gray-800 dark:text-gray-250 text-xs flex items-center gap-1.5 border-b border-gray-50 dark:border-gray-850 pb-2.5 mb-4">
              <Keyboard size={14} className="text-blue-500" />
              <span>Keyboard Shortcuts</span>
            </h3>

            <div className="space-y-3">
              {hotkeys.map((hk, i) => (
                <div key={i} className="flex items-center justify-between">
                  <span className="text-xs text-gray-500 dark:text-gray-450">{hk.desc}</span>
                  <div className="flex gap-1">
                    {hk.keys.map((k) => (
                      <kbd key={k} className="px-2 py-0.5 bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-md text-[10px] font-bold text-gray-600 dark:text-gray-300 shadow-xs font-mono">
                        {k}
                      </kbd>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-6 leading-relaxed">
            Note: Hotkeys are active in the workspace. Press the specified key while in the dashboard to quickly trigger views.
          </p>
        </div>

        {/* Feature Explanations Column */}
        <div className="md:col-span-2 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-5 shadow-xs">
          <h3 className="font-bold text-gray-800 dark:text-gray-250 text-xs flex items-center gap-1.5 border-b border-gray-50 dark:border-gray-850 pb-2.5 mb-4">
            <Sparkles size={14} className="text-blue-500" />
            <span>Productivity Methodologies</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-gray-700 dark:text-gray-300">
                <Clock size={13} className="text-blue-500" />
                <span>Pomodoro Technique</span>
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-450 leading-relaxed">
                Work for 25 minutes completely focused, then take a short 5-minute break. After completing 4 focus cycles, take a longer 15-minute rest. This helps keep concentration peak-high!
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-gray-700 dark:text-gray-300">
                <Flame size={13} className="text-orange-500" />
                <span>Streak Consistency</span>
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-450 leading-relaxed">
                Keeping a streak active keeps daily motivation active! Completing at least one task each calendar day adds XP multiplier bonuses and rewards exclusive achievements.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* FAQ Accordion Lists */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-xs space-y-4">
        <h3 className="font-bold text-gray-800 dark:text-gray-200 text-sm border-b border-gray-50 dark:border-gray-850 pb-3 mb-2 flex items-center gap-1.5">
          <MessageSquare size={16} className="text-blue-500" />
          <span>Frequently Asked Questions (FAQs)</span>
        </h3>

        <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
          {faqs.map((faq, i) => (
            <div key={i} className="space-y-1">
              <h4 className="text-xs font-extrabold text-gray-800 dark:text-gray-250">{faq.q}</h4>
              <p className="text-[11px] text-gray-500 dark:text-gray-450 leading-relaxed bg-gray-50/50 dark:bg-gray-950/20 p-2.5 rounded-xl border border-gray-100/30 dark:border-gray-800/20">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
