/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { ArrowLeft, ArrowRight, CheckCircle, Clock, Calendar, Plus, MessageSquare, AlertCircle } from "lucide-react";
import { motion } from "motion/react";
import { Task, Category, TaskStatus } from "../types";

interface KanbanViewProps {
  token: string | null;
  tasks: Task[];
  categories: Category[];
  onRefreshTasks: () => void;
  onSelectTask: (task: Task) => void;
  onAddTaskWithStatus: (status: TaskStatus, progress: number) => void;
}

export default function KanbanView({
  token,
  tasks,
  categories,
  onRefreshTasks,
  onSelectTask,
  onAddTaskWithStatus,
}: KanbanViewProps) {
  const activeTasks = tasks.filter((t) => !t.isArchived);

  // Partition tasks into columns
  // Todo: pending status
  // In Progress: in_progress with progress < 80
  // Review: in_progress with progress >= 80, or cancelled (for visualization we use in_progress >= 80)
  // Completed: completed status
  const todoTasks = activeTasks.filter((t) => t.status === "pending");
  const inProgressTasks = activeTasks.filter((t) => t.status === "in_progress" && (t.progress || 0) < 80);
  const reviewTasks = activeTasks.filter((t) => t.status === "in_progress" && (t.progress || 0) >= 80);
  const completedTasks = activeTasks.filter((t) => t.status === "completed");

  const columns = [
    { id: "todo", title: "Todo", tasksList: todoTasks, status: "pending" as TaskStatus, progress: 0 },
    { id: "in_progress", title: "In Progress", tasksList: inProgressTasks, status: "in_progress" as TaskStatus, progress: 30 },
    { id: "review", title: "Review", tasksList: reviewTasks, status: "in_progress" as TaskStatus, progress: 80 },
    { id: "completed", title: "Completed", tasksList: completedTasks, status: "completed" as TaskStatus, progress: 100 },
  ];

  // Shift task column (Move left or right)
  const handleMoveTask = async (task: Task, direction: "left" | "right") => {
    let nextStatus: TaskStatus = task.status;
    let nextProgress = task.progress || 0;

    if (task.status === "pending") {
      if (direction === "right") {
        nextStatus = "in_progress";
        nextProgress = 30;
      }
    } else if (task.status === "in_progress") {
      if (task.progress < 80) {
        if (direction === "left") {
          nextStatus = "pending";
          nextProgress = 0;
        } else {
          nextProgress = 80; // Shifting to Review
        }
      } else {
        if (direction === "left") {
          nextProgress = 30; // Shifting back to In Progress
        } else {
          nextStatus = "completed";
          nextProgress = 100;
        }
      }
    } else if (task.status === "completed") {
      if (direction === "left") {
        nextStatus = "in_progress";
        nextProgress = 80; // Shifting back to Review
      }
    }

    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: nextStatus,
          progress: nextProgress,
        }),
      });
      if (res.ok) {
        onRefreshTasks();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div id="kanban-view-container" className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-extrabold tracking-tight text-gray-900 dark:text-white flex items-center gap-2">
          <span>Agile Kanban Board</span>
          <span className="text-xs bg-gray-100 dark:bg-gray-800 text-gray-500 font-semibold px-2 py-0.5 rounded-full">
            {activeTasks.length} total tasks
          </span>
        </h2>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Visualize and update project lifecycles horizontally using Agile workflow columns.</p>
      </div>

      {/* Board Layout Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 overflow-x-auto pb-4">
        {columns.map((col) => (
          <div
            key={col.id}
            className="bg-gray-50/50 dark:bg-gray-950/40 border border-gray-100/50 dark:border-gray-850 p-4 rounded-2xl flex flex-col min-h-[450px] w-full min-w-[240px]"
          >
            {/* Column Header */}
            <div className="flex items-center justify-between border-b border-gray-100/40 dark:border-gray-800 pb-2.5 mb-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-gray-700 dark:text-gray-200">{col.title}</span>
                <span className="text-[10px] font-bold bg-gray-200/60 dark:bg-gray-800 text-gray-500 dark:text-gray-400 px-1.5 py-0.5 rounded-full">
                  {col.tasksList.length}
                </span>
              </div>
              <button
                onClick={() => onAddTaskWithStatus(col.status, col.progress)}
                className="p-1 rounded-md hover:bg-gray-200/50 dark:hover:bg-gray-800 text-gray-400 hover:text-blue-600 transition"
                title={`Create task in ${col.title}`}
              >
                <Plus size={12} />
              </button>
            </div>

            {/* Columns Cards stack */}
            <div className="flex-1 space-y-3 overflow-y-auto max-h-[500px] pr-1">
              {col.tasksList.length > 0 ? (
                col.tasksList.map((task) => {
                  const catObj = categories.find((c) => c.name.toLowerCase() === task.category.toLowerCase());
                  const color = catObj ? catObj.color : "#3B82F6";

                  return (
                    <div
                      key={task.id}
                      onClick={() => onSelectTask(task)}
                      className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl p-3.5 shadow-xs cursor-pointer hover:border-blue-200 dark:hover:border-blue-900 hover:-translate-y-0.5 transition flex flex-col gap-2.5 relative group"
                    >
                      {/* Movement Hover Buttons */}
                      <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition">
                        {col.id !== "todo" && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveTask(task, "left");
                            }}
                            className="p-1 rounded bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-500 hover:text-blue-600 transition"
                            title="Move column left"
                          >
                            <ArrowLeft size={10} />
                          </button>
                        )}
                        {col.id !== "completed" && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveTask(task, "right");
                            }}
                            className="p-1 rounded bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-500 hover:text-blue-600 transition"
                            title="Move column right"
                          >
                            <ArrowRight size={10} />
                          </button>
                        )}
                      </div>

                      {/* Title and Category */}
                      <div className="space-y-1.5 pr-8">
                        <span
                          className="text-[8px] font-extrabold px-1.5 py-0.5 rounded text-white uppercase tracking-wider"
                          style={{ backgroundColor: color }}
                        >
                          {task.category}
                        </span>
                        <h4 className={`text-xs font-bold leading-snug ${task.status === "completed" ? "line-through text-gray-400" : "text-gray-800 dark:text-gray-150"}`}>
                          {task.title}
                        </h4>
                      </div>

                      {/* Card Meta Stats (checklist and due dates) */}
                      <div className="flex items-center justify-between text-[9px] text-gray-400 dark:text-gray-500 border-t border-gray-50 dark:border-gray-850 pt-2">
                        <span className="flex items-center gap-1 font-semibold">
                          <Calendar size={10} />
                          <span>{task.dueDate}</span>
                        </span>
                        {task.checklist && task.checklist.length > 0 && (
                          <span className="font-bold">
                            Check: {task.checklist.filter((i) => i.completed).length}/{task.checklist.length}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="py-12 border-2 border-dashed border-gray-100 dark:border-gray-850 rounded-xl flex items-center justify-center text-center">
                  <p className="text-[10px] text-gray-400 dark:text-gray-500 italic font-medium">Empty Lane</p>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
