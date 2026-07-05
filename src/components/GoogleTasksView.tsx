/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import {
  ListTodo,
  RefreshCw,
  Plus,
  Trash2,
  CheckCircle,
  AlertCircle,
  ExternalLink,
  LogOut,
  FolderOpen,
  Calendar,
  Sparkles,
  ArrowRightLeft,
  CheckSquare,
  Clock,
  UserCheck
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { initAuth, googleSignIn, logoutGoogle, getAccessToken } from "../lib/googleAuth";
import {
  getGoogleTaskLists,
  getGoogleTasks,
  createGoogleTask,
  updateGoogleTask,
  deleteGoogleTask,
  GoogleTaskList,
  GoogleTask
} from "../lib/googleTasksService";
import { Category, Task } from "../types";

interface GoogleTasksViewProps {
  token: string | null; // Local token for ZenFocus API
  categories: Category[];
  onRefreshLocalTasks: () => void;
  onXpAwarded: (xp: number, levelUp: boolean, newLevel: number, achievements: any[]) => void;
}

export default function GoogleTasksView({
  token,
  categories,
  onRefreshLocalTasks,
  onXpAwarded,
}: GoogleTasksViewProps) {
  // Authentication status
  const [googleUser, setGoogleUser] = useState<any>(null);
  const [googleAccessToken, setGoogleAccessToken] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [needsGoogleAuth, setNeedsGoogleAuth] = useState(true);

  // App data states
  const [taskLists, setTaskLists] = useState<GoogleTaskList[]>([]);
  const [selectedListId, setSelectedListId] = useState<string>("");
  const [googleTasks, setGoogleTasks] = useState<GoogleTask[]>([]);
  const [isLoadingLists, setIsLoadingLists] = useState(false);
  const [isLoadingTasks, setIsLoadingTasks] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string>("");

  // Create Task form
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskNotes, setNewTaskNotes] = useState("");
  const [newTaskDueDate, setNewTaskDueDate] = useState("");
  const [isAddingTask, setIsAddingTask] = useState(false);

  // Import options
  const [importCategory, setImportCategory] = useState<string>("Personal");
  const [importPriority, setImportPriority] = useState<string>("medium");
  const [importingTaskId, setImportingTaskId] = useState<string | null>(null);

  // Initialize Auth state listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setGoogleUser(user);
        setGoogleAccessToken(token);
        setNeedsGoogleAuth(false);
      },
      () => {
        setNeedsGoogleAuth(true);
      }
    );
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Fetch lists when token is available
  useEffect(() => {
    if (googleAccessToken) {
      loadTaskLists();
    }
  }, [googleAccessToken]);

  // Fetch tasks when selected list changes
  useEffect(() => {
    if (googleAccessToken && selectedListId) {
      loadTasks(selectedListId);
    }
  }, [selectedListId, googleAccessToken]);

  const loadTaskLists = async () => {
    if (!googleAccessToken) return;
    setIsLoadingLists(true);
    setErrorMsg("");
    try {
      const lists = await getGoogleTaskLists(googleAccessToken);
      setTaskLists(lists);
      if (lists.length > 0 && !selectedListId) {
        setSelectedListId(lists[0].id);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Failed to load Google Task Lists.");
    } finally {
      setIsLoadingLists(false);
    }
  };

  const loadTasks = async (listId: string) => {
    if (!googleAccessToken) return;
    setIsLoadingTasks(true);
    setErrorMsg("");
    try {
      const tasks = await getGoogleTasks(googleAccessToken, listId);
      setGoogleTasks(tasks);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Failed to load Google Tasks.");
    } finally {
      setIsLoadingTasks(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsConnecting(true);
    setErrorMsg("");
    try {
      const result = await googleSignIn();
      if (result) {
        setGoogleUser(result.user);
        setGoogleAccessToken(result.accessToken);
        setNeedsGoogleAuth(false);
      }
    } catch (err: any) {
      console.error("Google authentication failed:", err);
      setErrorMsg(err.message || "Google Connection failed. Please check popup permissions.");
    } finally {
      setIsConnecting(false);
    }
  };

  const handleGoogleLogout = async () => {
    try {
      await logoutGoogle();
      setGoogleUser(null);
      setGoogleAccessToken(null);
      setTaskLists([]);
      setGoogleTasks([]);
      setSelectedListId("");
      setNeedsGoogleAuth(true);
    } catch (err) {
      console.error(err);
    }
  };

  // Toggle Checkbox state in Google Tasks
  const handleToggleTaskStatus = async (googleTask: GoogleTask) => {
    if (!googleAccessToken || !selectedListId) return;

    const originalStatus = googleTask.status;
    const nextStatus = originalStatus === "completed" ? "needsAction" : "completed";

    // Optimistic update
    setGoogleTasks((prev) =>
      prev.map((t) => (t.id === googleTask.id ? { ...t, status: nextStatus } : t))
    );

    try {
      await updateGoogleTask(googleAccessToken, selectedListId, googleTask.id, {
        status: nextStatus,
      });
    } catch (err: any) {
      console.error(err);
      // Revert on error
      setGoogleTasks((prev) =>
        prev.map((t) => (t.id === googleTask.id ? { ...t, status: originalStatus } : t))
      );
      setErrorMsg("Failed to update status on Google Tasks server: " + err.message);
    }
  };

  // Create Google Task
  const handleCreateGoogleTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !googleAccessToken || !selectedListId) return;

    setIsAddingTask(true);
    setErrorMsg("");

    try {
      const created = await createGoogleTask(googleAccessToken, selectedListId, {
        title: newTaskTitle.trim(),
        notes: newTaskNotes.trim() || undefined,
        due: newTaskDueDate || undefined,
      });

      setGoogleTasks((prev) => [created, ...prev]);
      setNewTaskTitle("");
      setNewTaskNotes("");
      setNewTaskDueDate("");
    } catch (err: any) {
      console.error(err);
      setErrorMsg("Failed to add task to Google Tasks: " + err.message);
    } finally {
      setIsAddingTask(false);
    }
  };

  // Secure Delete Task with Mandatory Confirmation Dialog
  const handleDeleteGoogleTask = async (taskId: string, title: string) => {
    if (!googleAccessToken || !selectedListId) return;

    // MANDATORY USER CONFIRMATION DIALOG BEFORE DESTRUCTIVE OPERATION
    const confirmed = window.confirm(
      `Are you sure you want to delete the Google Task "${title}"?\n\nThis will remove it permanently from Google Tasks servers. This action cannot be undone.`
    );
    if (!confirmed) return;

    setErrorMsg("");
    const originalTasks = [...googleTasks];

    // Optimistic update
    setGoogleTasks((prev) => prev.filter((t) => t.id !== taskId));

    try {
      await deleteGoogleTask(googleAccessToken, selectedListId, taskId);
    } catch (err: any) {
      console.error(err);
      // Revert on error
      setGoogleTasks(originalTasks);
      setErrorMsg("Failed to delete Google Task: " + err.message);
    }
  };

  // Gamified Import of Google Task into local ZenFocus App database
  const handleImportToLocal = async (googleTask: GoogleTask) => {
    if (!token) return;

    setImportingTaskId(googleTask.id);
    setErrorMsg("");

    const payload = {
      title: googleTask.title,
      description: googleTask.notes || "Imported from Google Tasks",
      category: importCategory,
      priority: importPriority,
      dueDate: googleTask.due ? googleTask.due.split("T")[0] : new Date().toISOString().split("T")[0],
      dueTime: "12:00",
      status: googleTask.status === "completed" ? "completed" : "pending",
      progress: googleTask.status === "completed" ? 100 : 0,
      tags: ["google-tasks"],
      notes: `*Synchronized with Google Task ID:* \`${googleTask.id}\``,
    };

    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok) {
        onRefreshLocalTasks();
        // Award XP and achievements for syncing tasks
        if (data.xpAwarded) {
          onXpAwarded(data.xpAwarded + 15, data.levelUp, data.newLevel, data.unlockedAchievements || []);
        }
      } else {
        setErrorMsg(data.error || "Failed to import task locally.");
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg("Local import failed: " + err.message);
    } finally {
      setImportingTaskId(null);
    }
  };

  // Sign In Page styling matching official Google Standards
  if (needsGoogleAuth) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-xs text-center space-y-6">
        <div className="w-16 h-16 bg-blue-100 dark:bg-blue-950/40 rounded-2xl flex items-center justify-center text-blue-600 dark:text-blue-400">
          <ListTodo size={32} />
        </div>
        <div className="max-w-md space-y-2">
          <h3 className="text-lg font-black text-gray-900 dark:text-white">Connect Google Tasks</h3>
          <p className="text-xs text-gray-400 dark:text-gray-500 leading-relaxed">
            Link your Google Workspace Account to manage your Google Tasks lists, complete tasks, create new ones, and import them directly to your gamified ZenFocus dashboard to earn additional XP.
          </p>
        </div>

        {errorMsg && (
          <div className="max-w-md p-3 bg-red-600/10 border border-red-600/20 rounded-xl text-red-500 text-xs font-semibold flex items-center gap-2">
            <AlertCircle size={14} className="flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Official Google Material Button design */}
        <button
          onClick={handleGoogleLogin}
          disabled={isConnecting}
          className="gsi-material-button inline-flex items-center justify-center border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-xl px-5 py-3 hover:bg-gray-50 dark:hover:bg-gray-750 transition cursor-pointer text-xs font-bold text-gray-700 dark:text-gray-200"
          style={{ cursor: "pointer" }}
        >
          <div className="gsi-material-button-content-wrapper flex items-center gap-3">
            <div className="gsi-material-button-icon w-4 h-4 flex items-center justify-center">
              <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: "block" }}>
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
              </svg>
            </div>
            <span className="gsi-material-button-contents">
              {isConnecting ? "Connecting Account..." : "Sign in with Google"}
            </span>
          </div>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Google Connected Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-2xl shadow-xs">
        <div className="flex items-center gap-3">
          {googleUser?.photoURL ? (
            <img
              src={googleUser.photoURL}
              alt="avatar"
              className="w-10 h-10 rounded-full object-cover border border-gray-200 dark:border-gray-800"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-gray-200">
              <UserCheck size={18} />
            </div>
          )}
          <div>
            <h3 className="text-sm font-black text-gray-900 dark:text-white flex items-center gap-2">
              <span>Google Tasks Cloud Integration</span>
              <span className="text-[10px] bg-green-500/10 text-green-500 border border-green-500/25 px-2 py-0.5 rounded-full font-bold">
                Connected
              </span>
            </h3>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 truncate">{googleUser?.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadTaskLists}
            className="p-2 bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-750 text-gray-500 dark:text-gray-300 rounded-xl transition cursor-pointer"
            title="Refresh lists"
          >
            <RefreshCw size={14} className={isLoadingLists || isLoadingTasks ? "animate-spin" : ""} />
          </button>
          <button
            onClick={handleGoogleLogout}
            className="flex items-center gap-1.5 px-3 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            <LogOut size={13} />
            <span>Disconnect</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-red-600/10 border border-red-600/20 rounded-xl text-red-500 text-xs font-semibold flex items-center gap-2">
          <AlertCircle size={14} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main Grid View */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Column: Lists Sidebar */}
        <div className="lg:col-span-1 space-y-3">
          <h4 className="text-[10px] uppercase tracking-wider font-extrabold text-gray-400 dark:text-gray-500 flex items-center gap-1.5 pl-1">
            <FolderOpen size={11} />
            <span>Google Lists</span>
          </h4>

          {isLoadingLists ? (
            <div className="space-y-2">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-10 bg-gray-100 dark:bg-gray-800 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-2 shadow-xs space-y-1">
              {taskLists.map((list) => {
                const isSelected = selectedListId === list.id;
                return (
                  <button
                    key={list.id}
                    onClick={() => setSelectedListId(list.id)}
                    className={`w-full flex items-center justify-between text-left px-3.5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      isSelected
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
                    }`}
                  >
                    <span className="truncate">{list.title}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Google Tasks List and Creation Form */}
        <div className="lg:col-span-3 space-y-6">
          {/* Create Task Inline Form */}
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-4 shadow-xs">
            <form onSubmit={handleCreateGoogleTask} className="space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-gray-50 dark:border-gray-850">
                <Plus size={14} className="text-blue-500" />
                <h4 className="text-xs font-black text-gray-800 dark:text-white">Quick Add to Google Tasks</h4>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <input
                    type="text"
                    required
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="E.g. Schedule meeting with operations lead..."
                    className="w-full text-xs font-semibold bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-2.5 text-gray-800 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <input
                    type="date"
                    value={newTaskDueDate}
                    onChange={(e) => setNewTaskDueDate(e.target.value)}
                    className="w-full text-xs font-semibold bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-2.5 text-gray-800 dark:text-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <input
                  type="text"
                  value={newTaskNotes}
                  onChange={(e) => setNewTaskNotes(e.target.value)}
                  placeholder="Task notes (optional details)..."
                  className="w-full text-xs font-semibold bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-2.5 text-gray-800 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isAddingTask}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 shadow-sm"
                >
                  {isAddingTask ? "Adding..." : "Add to Google"}
                </button>
              </div>
            </form>
          </div>

          {/* Import Settings Bar */}
          <div className="bg-amber-500/5 border border-amber-500/10 p-3.5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-bold text-gray-700 dark:text-gray-300">
            <div className="flex items-center gap-2">
              <Sparkles size={14} className="text-amber-500" />
              <span>Import local settings:</span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-gray-400">Category:</span>
                <select
                  value={importCategory}
                  onChange={(e) => setImportCategory(e.target.value)}
                  className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-[10px] py-1 px-1.5 focus:outline-none font-bold"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-gray-400">Priority:</span>
                <select
                  value={importPriority}
                  onChange={(e) => setImportPriority(e.target.value)}
                  className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-[10px] py-1 px-1.5 focus:outline-none font-bold"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>
          </div>

          {/* Tasks List Board */}
          <div className="space-y-3">
            <h4 className="text-[10px] uppercase tracking-wider font-extrabold text-gray-400 dark:text-gray-500 flex items-center gap-1.5 pl-1">
              <ListTodo size={11} />
              <span>Cloud Google Tasks</span>
            </h4>

            {isLoadingTasks ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-16 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : googleTasks.length === 0 ? (
              <div className="py-12 text-center bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-xs">
                <CheckCircle className="mx-auto text-gray-300 dark:text-gray-700 mb-3" size={32} />
                <p className="text-sm font-bold text-gray-700 dark:text-gray-300">All tasks completed!</p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">There are no tasks remaining in this Google Tasks list.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {googleTasks.map((task) => {
                  const isCompleted = task.status === "completed";
                  const isImporting = importingTaskId === task.id;

                  return (
                    <div
                      key={task.id}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border transition bg-white dark:bg-gray-900 shadow-xs hover:border-gray-250 dark:hover:border-gray-800 ${
                        isCompleted
                          ? "border-green-100 dark:border-green-950/20 bg-green-500/2 bg-gray-50/50"
                          : "border-gray-100 dark:border-gray-850"
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          onClick={() => handleToggleTaskStatus(task)}
                          className="mt-0.5 p-0.5 rounded text-gray-400 hover:text-blue-500 dark:hover:text-blue-400 transition"
                          title={isCompleted ? "Mark incomplete" : "Mark complete"}
                        >
                          <CheckSquare
                            size={16}
                            className={isCompleted ? "text-green-500 fill-green-500/10" : "text-gray-400"}
                          />
                        </button>

                        <div className="min-w-0">
                          <p
                            className={`text-xs font-bold text-gray-800 dark:text-gray-100 truncate ${
                              isCompleted ? "line-through text-gray-400 dark:text-gray-500" : ""
                            }`}
                          >
                            {task.title}
                          </p>
                          {task.notes && (
                            <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1 line-clamp-2">
                              {task.notes}
                            </p>
                          )}
                          {task.due && (
                            <div className="flex items-center gap-1 text-[9px] text-gray-400 mt-1.5">
                              <Calendar size={10} />
                              <span>{task.due.split("T")[0]}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2.5 flex-shrink-0">
                        {/* Import to ZenFocus button */}
                        <button
                          onClick={() => handleImportToLocal(task)}
                          disabled={isImporting}
                          className="flex items-center gap-1 px-2.5 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/10 rounded-xl text-[10px] font-bold transition cursor-pointer disabled:opacity-50"
                          title="Import to ZenFocus to play & gain XP"
                        >
                          <Sparkles size={11} className="animate-pulse" />
                          <span>{isImporting ? "Importing..." : "Play (Import)"}</span>
                        </button>

                        {/* Destructive Delete Button */}
                        <button
                          onClick={() => handleDeleteGoogleTask(task.id, task.title)}
                          className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition cursor-pointer"
                          title="Delete Google Task"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
