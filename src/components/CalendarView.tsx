/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { ChevronLeft, ChevronRight, CalendarDays, CheckCircle, Clock, Plus } from "lucide-react";
import { motion } from "motion/react";
import { Task, Category } from "../types";

interface CalendarViewProps {
  tasks: Task[];
  categories: Category[];
  onSelectTask: (task: Task) => void;
  onAddTaskOnDate: (dateStr: string) => void;
}

export default function CalendarView({ tasks, categories, onSelectTask, onAddTaskOnDate }: CalendarViewProps) {
  const [viewMode, setViewMode] = useState<"month" | "week" | "day">("month");
  const [currentDate, setCurrentDate] = useState(new Date());

  const activeTasks = tasks.filter((t) => !t.isArchived);

  // Month Helpers
  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const handlePrevRange = () => {
    const newDate = new Date(currentDate);
    if (viewMode === "month") {
      newDate.setMonth(newDate.getMonth() - 1);
    } else if (viewMode === "week") {
      newDate.setDate(newDate.getDate() - 7);
    } else {
      newDate.setDate(newDate.getDate() - 1);
    }
    setCurrentDate(newDate);
  };

  const handleNextRange = () => {
    const newDate = new Date(currentDate);
    if (viewMode === "month") {
      newDate.setMonth(newDate.getMonth() + 1);
    } else if (viewMode === "week") {
      newDate.setDate(newDate.getDate() + 7);
    } else {
      newDate.setDate(newDate.getDate() + 1);
    }
    setCurrentDate(newDate);
  };

  // RENDER MONTH VIEW
  const renderMonthGrid = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const daysInMonth = getDaysInMonth(year, month);
    const firstDayIndex = getFirstDayOfMonth(year, month); // 0 (Sun) to 6 (Sat)

    const dayCells = [];

    // Empty cells before first day
    for (let i = 0; i < firstDayIndex; i++) {
      dayCells.push(<div key={`empty-${i}`} className="h-24 bg-gray-50/50 dark:bg-gray-900/10 border border-gray-100/50 dark:border-gray-800/30" />);
    }

    // Days in Month
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${(month + 1).toString().padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
      const dayTasks = activeTasks.filter((t) => t.dueDate === dateStr);

      const isToday =
        new Date().getDate() === day &&
        new Date().getMonth() === month &&
        new Date().getFullYear() === year;

      dayCells.push(
        <div
          key={`day-${day}`}
          className={`h-24 p-2 border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 flex flex-col justify-between group relative transition-colors hover:bg-blue-500/5 ${
            isToday ? "ring-1 ring-blue-500 bg-blue-50/10" : ""
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-xs font-extrabold ${isToday ? "text-blue-600 bg-blue-50 dark:bg-blue-950/40 p-1 rounded-md" : "text-gray-500"}`}>
              {day}
            </span>
            <button
              onClick={() => onAddTaskOnDate(dateStr)}
              className="p-0.5 rounded opacity-0 group-hover:opacity-100 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 hover:text-blue-500 transition"
              title="Add task on this date"
            >
              <Plus size={10} />
            </button>
          </div>

          <div className="flex-1 mt-1 overflow-y-auto space-y-1 pr-0.5 max-h-[52px]">
            {dayTasks.map((task) => {
              const catObj = categories.find((c) => c.name.toLowerCase() === task.category.toLowerCase());
              const color = catObj ? catObj.color : "#3B82F6";

              return (
                <div
                  key={task.id}
                  onClick={() => onSelectTask(task)}
                  className="px-1.5 py-0.5 rounded text-[9px] font-bold truncate text-white cursor-pointer select-none"
                  style={{ backgroundColor: color }}
                  title={`${task.title} (${task.status})`}
                >
                  {task.title}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-7 border-t border-l border-gray-100 dark:border-gray-850">
        {/* Weekday headers */}
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((wd) => (
          <div key={wd} className="py-2 text-center text-[10px] font-extrabold uppercase tracking-wider text-gray-400 border-r border-b border-gray-100 dark:border-gray-850 bg-gray-50 dark:bg-gray-850">
            {wd}
          </div>
        ))}
        {dayCells}
      </div>
    );
  };

  // RENDER WEEK VIEW (Horizontal Weekday Columns)
  const renderWeekGrid = () => {
    // Get start of week (Sunday)
    const startOfWeek = new Date(currentDate);
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());

    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(d.getDate() + i);
      days.push(d);
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
        {days.map((day, idx) => {
          const dateStr = day.toISOString().split("T")[0];
          const dayTasks = activeTasks.filter((t) => t.dueDate === dateStr);
          const isToday = new Date().toISOString().split("T")[0] === dateStr;

          return (
            <div
              key={idx}
              className={`border border-gray-100 dark:border-gray-800 rounded-2xl bg-white dark:bg-gray-900 p-3 min-h-[300px] flex flex-col ${
                isToday ? "ring-1 ring-blue-500 bg-blue-500/5" : ""
              }`}
            >
              <div className="flex items-center justify-between border-b border-gray-50 dark:border-gray-850 pb-2 mb-3">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400">
                    {day.toLocaleDateString("en-US", { weekday: "short" })}
                  </p>
                  <p className={`text-sm font-black mt-0.5 ${isToday ? "text-blue-600" : "text-gray-850 dark:text-white"}`}>
                    {day.getDate()}
                  </p>
                </div>
                <button
                  onClick={() => onAddTaskOnDate(dateStr)}
                  className="p-1 rounded-lg bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-400 hover:text-blue-600 transition"
                  title="Add task"
                >
                  <Plus size={12} />
                </button>
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto max-h-[350px]">
                {dayTasks.length > 0 ? (
                  dayTasks.map((task) => {
                    const catObj = categories.find((c) => c.name.toLowerCase() === task.category.toLowerCase());
                    const color = catObj ? catObj.color : "#3B82F6";

                    return (
                      <div
                        key={task.id}
                        onClick={() => onSelectTask(task)}
                        className="p-2.5 rounded-xl border border-gray-50 dark:border-gray-850 bg-gray-50/20 dark:bg-gray-950/20 hover:bg-white dark:hover:bg-gray-850 transition cursor-pointer flex flex-col gap-1.5"
                      >
                        <span
                          className="w-fit text-[8px] font-extrabold px-1.5 py-0.5 rounded text-white uppercase tracking-wider"
                          style={{ backgroundColor: color }}
                        >
                          {task.category}
                        </span>
                        <p className={`text-xs font-semibold ${task.status === "completed" ? "line-through text-gray-400" : "text-gray-800 dark:text-gray-200"}`}>
                          {task.title}
                        </p>
                        <span className="text-[9px] text-gray-400 dark:text-gray-500 flex items-center gap-1 font-medium">
                          <Clock size={10} />
                          <span>{task.dueTime || "12:00"}</span>
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-[10px] text-gray-400 dark:text-gray-500 text-center py-6 italic font-medium">Empty Day</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  // RENDER DAILY LIST VIEW
  const renderDayView = () => {
    const dateStr = currentDate.toISOString().split("T")[0];
    const dayTasks = activeTasks.filter((t) => t.dueDate === dateStr);

    return (
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-xs max-w-2xl mx-auto">
        <div className="flex items-center justify-between border-b border-gray-50 dark:border-gray-800 pb-3 mb-4">
          <div>
            <h4 className="text-base font-bold text-gray-900 dark:text-white">
              {currentDate.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
            </h4>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{dayTasks.length} tasks scheduled</p>
          </div>
          <button
            onClick={() => onAddTaskOnDate(dateStr)}
            className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition"
          >
            <Plus size={12} />
            <span>Add Task</span>
          </button>
        </div>

        <div className="space-y-3">
          {dayTasks.length > 0 ? (
            dayTasks.map((task) => {
              const catObj = categories.find((c) => c.name.toLowerCase() === task.category.toLowerCase());
              const color = catObj ? catObj.color : "#3B82F6";

              return (
                <div
                  key={task.id}
                  onClick={() => onSelectTask(task)}
                  className="p-3.5 rounded-xl border border-gray-100 dark:border-gray-800 hover:border-blue-100 dark:hover:border-blue-900 hover:bg-gray-50/20 dark:hover:bg-gray-900/10 cursor-pointer transition flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
                    <div className="min-w-0">
                      <p className={`text-xs font-bold truncate ${task.status === "completed" ? "line-through text-gray-400" : "text-gray-800 dark:text-gray-200"}`}>
                        {task.title}
                      </p>
                      <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5 flex items-center gap-1 font-medium">
                        <Clock size={10} />
                        <span>Due at {task.dueTime || "12:00"}</span>
                      </p>
                    </div>
                  </div>

                  <span
                    className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                      task.priority === "urgent"
                        ? "bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400"
                        : "bg-gray-50 dark:bg-gray-800 text-gray-500"
                    }`}
                  >
                    {task.priority}
                  </span>
                </div>
              );
            })
          ) : (
            <div className="py-12 text-center text-gray-400 dark:text-gray-500 text-xs italic font-medium">
              No tasks scheduled for this date. Click Add Task to schedule one!
            </div>
          )}
        </div>
      </div>
    );
  };

  // Header Month Display
  const getHeaderTitle = () => {
    if (viewMode === "month") {
      return currentDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    } else if (viewMode === "week") {
      const start = new Date(currentDate);
      start.setDate(start.getDate() - start.getDay());
      const end = new Date(start);
      end.setDate(end.getDate() + 6);
      return `${start.toLocaleDateString("en-US", { month: "short", day: "numeric" })} - ${end.toLocaleDateString(
        "en-US",
        { month: "short", day: "numeric", year: "numeric" }
      )}`;
    } else {
      return currentDate.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
    }
  };

  return (
    <div id="calendar-view-container" className="space-y-6">
      {/* Calendar Header with toggles and selectors */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-gray-900 dark:text-white flex items-center gap-2">
            <CalendarDays className="text-blue-500" size={20} />
            <span>Interactive Calendar</span>
          </h2>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Plan and coordinate due tasks visually in full daily/weekly/monthly grids.</p>
        </div>

        {/* View Mode Switcher tabs */}
        <div className="flex bg-gray-100 dark:bg-gray-850 p-1 rounded-xl w-fit">
          {(["month", "week", "day"] as const).map((mode) => (
            <button
              key={mode}
              id={`btn-cal-mode-${mode}`}
              onClick={() => setViewMode(mode)}
              className={`text-xs px-3.5 py-1.5 font-bold rounded-lg transition capitalize ${
                viewMode === mode
                  ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-xs"
                  : "text-gray-500 hover:text-gray-800 dark:hover:text-gray-200"
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Navigator Bar */}
      <div className="flex items-center justify-between bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-2xl shadow-xs">
        <h3 className="font-extrabold text-gray-800 dark:text-gray-100 text-sm sm:text-base leading-none">
          {getHeaderTitle()}
        </h3>

        <div className="flex items-center gap-2">
          <button
            id="cal-prev-btn"
            onClick={handlePrevRange}
            className="p-1.5 rounded-lg border border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 transition cursor-pointer"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            id="cal-today-btn"
            onClick={() => setCurrentDate(new Date())}
            className="px-3 py-1.5 border border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg text-xs font-bold text-gray-500 dark:text-gray-400 transition cursor-pointer"
          >
            Today
          </button>
          <button
            id="cal-next-btn"
            onClick={handleNextRange}
            className="p-1.5 rounded-lg border border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 transition cursor-pointer"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Main Grid Render */}
      <div id="calendar-grid-card" className="bg-white dark:bg-gray-900 rounded-2xl overflow-hidden shadow-xs">
        {viewMode === "month" ? renderMonthGrid() : viewMode === "week" ? renderWeekGrid() : renderDayView()}
      </div>
    </div>
  );
}
