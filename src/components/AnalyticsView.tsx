/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { BarChart3, TrendingUp, PieChart, ShieldCheck, Flame, Star, Zap, Award, Target, HelpCircle } from "lucide-react";
import { motion } from "motion/react";
import { Task, Category, User } from "../types";

interface AnalyticsViewProps {
  user: User | null;
  tasks: Task[];
  categories: Category[];
}

export default function AnalyticsView({ user, tasks, categories }: AnalyticsViewProps) {
  const activeTasks = tasks.filter((t) => !t.isArchived);
  const total = activeTasks.length;
  const completed = activeTasks.filter((t) => t.status === "completed").length;
  const inProgress = activeTasks.filter((t) => t.status === "in_progress").length;
  const pending = activeTasks.filter((t) => t.status === "pending").length;

  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  // Category Distribution calculations
  const categoryStats = categories.map((cat) => {
    const count = activeTasks.filter((t) => t.category.toLowerCase() === cat.name.toLowerCase()).length;
    const completedCount = activeTasks.filter(
      (t) => t.category.toLowerCase() === cat.name.toLowerCase() && t.status === "completed"
    ).length;

    return {
      name: cat.name,
      color: cat.color,
      count,
      completedCount,
      rate: count > 0 ? Math.round((completedCount / count) * 100) : 0,
    };
  });

  // Priority Distribution calculations
  const priorityStats = ["low", "medium", "high", "urgent"].map((prio) => {
    const count = activeTasks.filter((t) => t.priority === prio).length;
    return { name: prio, count };
  });

  // Calculate Productivity Score
  let productivityScore = 0;
  if (total > 0) {
    productivityScore = Math.round((completed / total) * 100);
  }
  productivityScore = Math.min(100, productivityScore + (user ? user.streak * 2 : 0));

  return (
    <div id="analytics-view-container" className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-extrabold tracking-tight text-gray-900 dark:text-white flex items-center gap-2">
          <BarChart3 className="text-blue-500" size={20} />
          <span>Productivity Analytics & Achievements</span>
        </h2>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
          Deep-dive insights into task execution, category allocations, and level progressions.
        </p>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Productivity Score radial dial */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-xs flex flex-col items-center justify-center text-center">
          <h3 className="font-bold text-gray-800 dark:text-gray-200 text-sm mb-4 self-start flex items-center gap-1.5">
            <Target size={16} className="text-blue-500" />
            <span>Completion Rate</span>
          </h3>
          <div className="relative w-36 h-36 flex items-center justify-center mb-4">
            <svg className="absolute w-full h-full transform -rotate-90">
              <circle cx="72" cy="72" r="58" className="stroke-gray-100 dark:stroke-gray-800 fill-none" strokeWidth="8" />
              <motion.circle
                cx="72"
                cy="72"
                r="58"
                className="stroke-blue-600 fill-none"
                strokeWidth="8"
                strokeDasharray={2 * Math.PI * 58}
                animate={{ strokeDashoffset: (2 * Math.PI * 58) * (1 - completionRate / 100) }}
                transition={{ duration: 1.2, ease: "easeOut" }}
                strokeLinecap="round"
              />
            </svg>
            <div className="text-center">
              <span className="text-3xl font-black text-gray-900 dark:text-white">{completionRate}%</span>
              <p className="text-[9px] text-gray-400 dark:text-gray-500 uppercase tracking-wider font-bold mt-0.5">Tasks Finished</p>
            </div>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 leading-normal max-w-[220px]">
            You have completed <span className="font-bold text-gray-800 dark:text-gray-200">{completed}</span> of{" "}
            <span className="font-bold text-gray-800 dark:text-gray-200">{total}</span> total assigned tasks.
          </p>
        </div>

        {/* Categories Distribution Breakdown Panel */}
        <div className="md:col-span-2 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-xs">
          <h3 className="font-bold text-gray-800 dark:text-gray-200 text-sm mb-4 flex items-center gap-1.5">
            <PieChart size={16} className="text-blue-500" />
            <span>Category Distribution & Efficiency</span>
          </h3>
          <div className="space-y-4 max-h-[220px] overflow-y-auto pr-1">
            {categoryStats.map((stat, i) => (
              <div key={i} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: stat.color }} />
                    {stat.name} ({stat.count} tasks)
                  </span>
                  <span className="text-gray-500 dark:text-gray-400">{stat.rate}% efficient</span>
                </div>
                <div className="w-full bg-gray-100 dark:bg-gray-800 h-2 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ backgroundColor: stat.color }}
                    initial={{ width: 0 }}
                    animate={{ width: `${stat.count > 0 ? (stat.completedCount / stat.count) * 100 : 0}%` }}
                    transition={{ duration: 1, delay: i * 0.05 }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Gamification Level milestones & Achievements Panel */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between border-b border-gray-50 dark:border-gray-850 pb-3">
          <h3 className="font-bold text-gray-800 dark:text-gray-200 text-sm flex items-center gap-1.5">
            <Award className="text-amber-500 animate-pulse" size={18} />
            <span>Badges & Gamification Milestones</span>
          </h3>
          <span className="text-xs text-gray-400 dark:text-gray-500 font-bold uppercase">
            XP: {user ? user.xp : 0} • Level {user ? user.level : 1}
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Preset achievement card displays */}
          {[
            { id: "ach-1", title: "First Step", desc: "Complete 1 task", icon: "CheckCircle", reqType: "tasks_completed", reqVal: 1 },
            { id: "ach-2", title: "Super Organizer", desc: "Complete 10 tasks", icon: "Award", reqType: "tasks_completed", reqVal: 10 },
            { id: "ach-4", title: "Consistency", desc: "Achieve 5-day streak", icon: "Flame", reqType: "streak_reached", reqVal: 5 },
            { id: "ach-6", title: "Zen Focus", desc: "Complete 5 Pomodoros", icon: "Zap", reqType: "pomodoros_completed", reqVal: 5 },
          ].map((def) => {
            // Check if unlocked in user list
            const isUnlocked = user?.achievements?.some((a) => a.id === def.id);

            return (
              <div
                key={def.id}
                className={`p-4 rounded-2xl border text-center relative flex flex-col items-center justify-center gap-2 transition ${
                  isUnlocked
                    ? "bg-amber-500/5 border-amber-500/20 text-amber-950 dark:text-amber-300"
                    : "bg-gray-50/50 dark:bg-gray-950/20 border-gray-100 dark:border-gray-850 text-gray-400"
                }`}
              >
                <div
                  className={`p-3 rounded-xl flex items-center justify-center ${
                    isUnlocked
                      ? "bg-amber-500/10 text-amber-500 scale-110"
                      : "bg-gray-100 dark:bg-gray-800 text-gray-400"
                  } transition-all`}
                >
                  {def.icon === "Flame" ? (
                    <Flame size={20} className={isUnlocked ? "fill-amber-500" : ""} />
                  ) : def.icon === "Award" ? (
                    <Award size={20} />
                  ) : def.icon === "Zap" ? (
                    <Zap size={20} className={isUnlocked ? "fill-amber-500" : ""} />
                  ) : (
                    <ShieldCheck size={20} />
                  )}
                </div>
                <p className="text-xs font-extrabold truncate w-full">{def.title}</p>
                <p className="text-[9px] text-gray-400 dark:text-gray-500 leading-tight">{def.desc}</p>
                {isUnlocked ? (
                  <span className="absolute top-2 right-2 text-[8px] bg-green-500 text-white px-1.5 py-0.5 rounded-full font-bold">
                    UNLOCKED
                  </span>
                ) : (
                  <span className="absolute top-2 right-2 text-[8px] bg-gray-100 dark:bg-gray-800 text-gray-400 px-1.5 py-0.5 rounded-full font-bold">
                    LOCKED
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Priority Allocations Horizontal Stacking progress bar */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-xs">
        <h3 className="font-bold text-gray-800 dark:text-gray-200 text-sm mb-4">Task Priority Allocation</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {priorityStats.map((stat) => (
            <div key={stat.name} className="p-4 rounded-xl bg-gray-50/50 dark:bg-gray-950/20 border border-gray-100/50 dark:border-gray-800/50">
              <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${
                stat.name === "urgent"
                  ? "bg-red-50 dark:bg-red-950/20 text-red-600"
                  : stat.name === "high"
                  ? "bg-orange-50 dark:bg-orange-950/20 text-orange-600"
                  : stat.name === "medium"
                  ? "bg-blue-50 dark:bg-blue-950/20 text-blue-600"
                  : "bg-gray-50 dark:bg-gray-800 text-gray-500"
              }`}>
                {stat.name}
              </span>
              <p className="text-xl font-extrabold text-gray-850 dark:text-white mt-2">{stat.count}</p>
              <p className="text-[10px] text-gray-400 dark:text-gray-500">active tasks</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
