/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { CheckCircle, Clock, AlertTriangle, Flame, Award, Zap, ChevronRight, Activity, CalendarDays } from "lucide-react";
import { motion } from "motion/react";
import { Task, ActivityLog, User } from "../types";

interface DashboardViewProps {
  user: User | null;
  tasks: Task[];
  logs: ActivityLog[];
  onViewChange: (view: string) => void;
  onSelectTask: (task: Task) => void;
}

export default function DashboardView({ user, tasks, logs, onViewChange, onSelectTask }: DashboardViewProps) {
  const activeTasks = tasks.filter((t) => !t.isArchived);
  const total = activeTasks.length;
  const completed = activeTasks.filter((t) => t.status === "completed").length;
  const pending = activeTasks.filter((t) => t.status === "pending").length;
  const inProgress = activeTasks.filter((t) => t.status === "in_progress").length;

  const todayStr = new Date().toISOString().split("T")[0];
  const overdue = activeTasks.filter(
    (t) => t.dueDate < todayStr && t.status !== "completed" && t.status !== "cancelled"
  ).length;

  const todaysTasks = activeTasks.filter((t) => t.dueDate === todayStr);

  // Productivity Score Calculation
  let productivityScore = 0;
  const activeTotalCount = total - activeTasks.filter((t) => t.status === "cancelled").length;
  if (activeTotalCount > 0) {
    productivityScore = Math.round((completed / activeTotalCount) * 100);
  }
  // Add streak bonus to score
  productivityScore = Math.min(100, productivityScore + (user ? user.streak * 2 : 0));

  // XP Progress Calculation
  const currentLevel = user ? user.level : 1;
  const currentXp = user ? user.xp : 0;
  const xpNeededForCurrent = Math.pow(currentLevel - 1, 2) * 100;
  const xpNeededForNext = Math.pow(currentLevel, 2) * 100;
  const levelXpProgress = currentXp - xpNeededForCurrent;
  const levelXpRequired = xpNeededForNext - xpNeededForCurrent;
  const levelProgressPct = levelXpRequired > 0 ? Math.min(100, Math.round((levelXpProgress / levelXpRequired) * 100)) : 0;

  // Render linear trend SVG graph for last 7 days
  const getWeeklyChartData = () => {
    const trendData = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayStr = d.toISOString().split("T")[0];
      const completedOnDay = tasks.filter(
        (t) => t.status === "completed" && t.updatedDate && t.updatedDate.split("T")[0] === dayStr
      ).length;
      const createdOnDay = tasks.filter(
        (t) => t.createdDate && t.createdDate.split("T")[0] === dayStr
      ).length;

      trendData.push({
        dayName: d.toLocaleDateString("en-US", { weekday: "short" }),
        completed: completedOnDay,
        created: createdOnDay,
      });
    }
    return trendData;
  };

  const chartData = getWeeklyChartData();
  const maxChartVal = Math.max(...chartData.flatMap((d) => [d.completed, d.created, 4]));

  return (
    <div id="dashboard-view-container" className="space-y-6">
      {/* Welcome Header banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-blue-500/10 via-indigo-500/5 to-transparent dark:from-blue-950/20 p-6 rounded-2xl border border-blue-500/10">
        <div>
          <h2 className="text-xl md:text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            Hello, {user ? user.name : "Champion"}! 👋
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {total === 0
              ? "You don't have any tasks scheduled. Let's create your first task!"
              : overdue > 0
              ? `You have ${overdue} overdue tasks needing attention. Let's knock them out!`
              : "Welcome back! Your schedule is looking clean. Have an amazing focus session today!"}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            id="dash-quick-tasks-btn"
            onClick={() => onViewChange("tasks")}
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition shadow-sm cursor-pointer"
          >
            <span>Manage Tasks</span>
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-xl flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400">
            <Activity size={18} />
          </div>
          <div>
            <p className="text-[10px] text-gray-400 dark:text-gray-500 font-medium">Total Active</p>
            <p className="text-lg font-bold text-gray-900 dark:text-white">{total}</p>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-xl flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-green-50 dark:bg-green-950/20 text-green-600 dark:text-green-400">
            <CheckCircle size={18} />
          </div>
          <div>
            <p className="text-[10px] text-gray-400 dark:text-gray-500 font-medium">Completed</p>
            <p className="text-lg font-bold text-gray-900 dark:text-white">{completed}</p>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-xl flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400">
            <Clock size={18} />
          </div>
          <div>
            <p className="text-[10px] text-gray-400 dark:text-gray-500 font-medium">In Progress</p>
            <p className="text-lg font-bold text-gray-900 dark:text-white">{inProgress + pending}</p>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-xl flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400">
            <AlertTriangle size={18} />
          </div>
          <div>
            <p className="text-[10px] text-gray-400 dark:text-gray-500 font-medium">Overdue</p>
            <p className="text-lg font-bold text-gray-900 dark:text-white">{overdue}</p>
          </div>
        </div>
      </div>

      {/* Gamification, Level & Productivity Double Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gamification Panel */}
        <div className="lg:col-span-2 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-800 dark:text-gray-100 text-sm flex items-center gap-1.5">
                <Award className="text-amber-500 animate-pulse" size={16} />
                <span>Productivity Level</span>
              </h3>
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 text-xs font-bold text-orange-500">
                  <Flame size={14} className="fill-orange-500" />
                  <span>{user ? user.streak : 1} Day Streak</span>
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white font-extrabold text-lg shadow-md">
                {currentLevel}
              </div>
              <div className="flex-1">
                <div className="flex justify-between text-xs mb-1 font-medium">
                  <span className="text-gray-500 dark:text-gray-400">Level Progression</span>
                  <span className="text-gray-700 dark:text-gray-200">
                    {currentXp} / {xpNeededForNext} XP
                  </span>
                </div>
                {/* Visual Progress Bar */}
                <div className="w-full bg-gray-100 dark:bg-gray-800 h-2.5 rounded-full overflow-hidden">
                  <motion.div
                    className="bg-blue-600 h-full rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${levelProgressPct}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                  />
                </div>
                <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1.5">
                  Complete tasks, use Pomodoros, and keep streaks active to earn XP!
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-50 dark:border-gray-800 pt-4 mt-2">
            <h4 className="text-xs font-bold text-gray-700 dark:text-gray-300 mb-3">Recent Achievements Unlocked</h4>
            <div className="grid grid-cols-2 gap-3">
              {user?.achievements && user.achievements.length > 0 ? (
                user.achievements.slice(0, 2).map((ach: any) => (
                  <div key={ach.id} className="p-2.5 rounded-xl bg-amber-500/5 border border-amber-500/10 flex items-start gap-2.5">
                    <div className="p-1.5 bg-amber-500/10 rounded-lg text-amber-600 dark:text-amber-400">
                      <Zap size={14} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-gray-800 dark:text-gray-100 truncate">{ach.title}</p>
                      <p className="text-[9px] text-gray-400 dark:text-gray-500 truncate">{ach.description}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-2 py-3 text-center border border-dashed border-gray-100 dark:border-gray-800 rounded-xl">
                  <p className="text-[10px] text-gray-400 dark:text-gray-500">No achievements unlocked yet. Finish a task to unlock!</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Dynamic Circular Productivity Gauge */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-xs flex flex-col items-center justify-center text-center">
          <h3 className="font-semibold text-gray-800 dark:text-gray-100 text-sm mb-4 self-start">Productivity Score</h3>
          <div className="relative w-32 h-32 flex items-center justify-center mb-3">
            <svg className="absolute w-full h-full transform -rotate-90">
              <circle cx="64" cy="64" r="52" className="stroke-gray-100 dark:stroke-gray-800 fill-none" strokeWidth="8" />
              <motion.circle
                cx="64"
                cy="64"
                r="52"
                className="stroke-blue-600 fill-none"
                strokeWidth="8"
                strokeDasharray={2 * Math.PI * 52}
                animate={{ strokeDashoffset: (2 * Math.PI * 52) * (1 - productivityScore / 100) }}
                transition={{ duration: 1.2, ease: "easeOut" }}
                strokeLinecap="round"
              />
            </svg>
            <div className="flex flex-col items-center">
              <span className="text-2xl font-black text-gray-900 dark:text-white">{productivityScore}%</span>
              <span className="text-[9px] text-gray-400 dark:text-gray-500 font-semibold uppercase tracking-wider">Efficient</span>
            </div>
          </div>
          <p className="text-[10px] text-gray-500 dark:text-gray-400 leading-relaxed max-w-[200px]">
            Based on completed ratio weighted by active streak counters. Keep it up!
          </p>
        </div>
      </div>

      {/* Main Charts & Activity Double Column */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Productivity Custom Line Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-gray-800 dark:text-gray-100 text-sm">Weekly Activity</h3>
              <p className="text-[10px] text-gray-400 dark:text-gray-500">Comparing tasks created vs tasks completed</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1.5 text-blue-500 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block" />
                Created
              </span>
              <span className="flex items-center gap-1.5 text-green-500 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-green-500 inline-block" />
                Completed
              </span>
            </div>
          </div>

          {/* SVG Custom High-Fidelity Bar Chart */}
          <div className="h-44 w-full flex items-end justify-between px-2 pt-4 relative">
            {chartData.map((d, i) => {
              const createdHeight = (d.created / maxChartVal) * 100;
              const completedHeight = (d.completed / maxChartVal) * 100;

              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-2 group cursor-pointer relative z-10">
                  {/* Tooltip */}
                  <div className="absolute bottom-full mb-1 opacity-0 group-hover:opacity-100 pointer-events-none transition bg-gray-900 text-white text-[9px] rounded px-2 py-1 flex flex-col gap-0.5 z-20 shadow-lg text-center font-semibold min-w-[70px]">
                    <span className="text-blue-400">Created: {d.created}</span>
                    <span className="text-green-400">Done: {d.completed}</span>
                  </div>

                  <div className="w-full flex justify-center items-end gap-1.5 h-28 border-b border-gray-100 dark:border-gray-800">
                    <motion.div
                      className="w-2 rounded-t-xs bg-blue-500"
                      initial={{ height: 0 }}
                      animate={{ height: `${createdHeight}%` }}
                      transition={{ duration: 0.8, delay: i * 0.05 }}
                    />
                    <motion.div
                      className="w-2 rounded-t-xs bg-green-500"
                      initial={{ height: 0 }}
                      animate={{ height: `${completedHeight}%` }}
                      transition={{ duration: 0.8, delay: i * 0.05 + 0.1 }}
                    />
                  </div>
                  <span className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 mt-1">{d.dayName}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent logs and Activities */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-semibold text-gray-800 dark:text-gray-100 text-sm mb-4">Recent Activity Timeline</h3>
            <div className="space-y-4 max-h-56 overflow-y-auto pr-1">
              {logs.length > 0 ? (
                logs.slice(0, 5).map((log) => {
                  const logDate = new Date(log.timestamp);
                  const timeFormatted = logDate.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

                  return (
                    <div key={log.id} className="flex gap-3 items-start relative pl-1">
                      {/* Bullet point indicator */}
                      <div className="relative z-10 flex-shrink-0 w-2 h-2 rounded-full bg-blue-500 mt-1.5" />
                      <div>
                        <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 leading-tight">
                          {log.details}
                        </p>
                        <span className="text-[9px] text-gray-400 dark:text-gray-500 uppercase tracking-wide font-mono mt-0.5 inline-block">
                          {timeFormatted}
                        </span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="py-6 text-center text-gray-400 dark:text-gray-500 text-xs">
                  No registered activity logs yet. Create or complete tasks to fill the timeline.
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-gray-50 dark:border-gray-800 pt-4 mt-4 flex items-center justify-between text-xs font-semibold">
            <span className="text-gray-500 dark:text-gray-400">Total Activities Logged:</span>
            <span className="text-gray-800 dark:text-gray-200">{logs.length}</span>
          </div>
        </div>
      </div>

      {/* Today's Tasks Section */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <CalendarDays className="text-blue-500" size={18} />
            <h3 className="font-semibold text-gray-800 dark:text-gray-100 text-sm">Today's Schedule</h3>
          </div>
          <span className="text-xs text-gray-400 dark:text-gray-500">
            {todaysTasks.length} {todaysTasks.length === 1 ? "task" : "tasks"} today
          </span>
        </div>

        {todaysTasks.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {todaysTasks.map((t) => (
              <div
                key={t.id}
                onClick={() => onSelectTask(t)}
                className="p-3.5 rounded-xl border border-gray-50 dark:border-gray-800 hover:border-blue-100 dark:hover:border-blue-900 bg-gray-50/30 dark:bg-gray-950/20 hover:bg-white dark:hover:bg-gray-900 transition flex items-center justify-between cursor-pointer group"
              >
                <div className="min-w-0 pr-2">
                  <p className="text-xs font-semibold text-gray-800 dark:text-gray-200 group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate">
                    {t.title}
                  </p>
                  <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5 truncate">
                    {t.category} • {t.dueTime}
                  </p>
                </div>
                <span
                  className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                    t.priority === "urgent"
                      ? "bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400"
                      : t.priority === "high"
                      ? "bg-orange-50 dark:bg-orange-950/20 text-orange-600"
                      : t.priority === "medium"
                      ? "bg-blue-50 dark:bg-blue-950/20 text-blue-600"
                      : "bg-gray-50 dark:bg-gray-800 text-gray-500"
                  }`}
                >
                  {t.priority}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-6 text-center text-gray-400 dark:text-gray-500 text-xs">
            No scheduled tasks due today. Sweet! Enjoy your free time or prepare for tomorrow.
          </div>
        )}
      </div>
    </div>
  );
}
