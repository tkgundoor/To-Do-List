/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import {
  LayoutDashboard,
  CheckSquare,
  CalendarDays,
  Columns4,
  BarChart3,
  Settings,
  UserCircle2,
  HelpCircle,
  Clock,
  Mic,
  Sun,
  Moon,
  LogOut,
  Bell,
  Sparkles,
  Flame,
  User,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Plus,
  Eye,
  EyeOff,
  ListTodo
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

import { User as UserType, Task, Category, ActivityLog, Priority, TaskStatus } from "./types";
import DashboardView from "./components/DashboardView";
import GoogleTasksView from "./components/GoogleTasksView";
import TasksView from "./components/TasksView";
import CalendarView from "./components/CalendarView";
import KanbanView from "./components/KanbanView";
import AnalyticsView from "./components/AnalyticsView";
import SettingsView from "./components/SettingsView";
import ProfileView from "./components/ProfileView";
import HelpView from "./components/HelpView";
import PomodoroTimer from "./components/PomodoroTimer";
import VoiceInput from "./components/VoiceInput";

// Main App Container
export default function App() {
  // Global auth state
  const [token, setToken] = useState<string | null>(localStorage.getItem("token"));
  const [user, setUser] = useState<UserType | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);

  // Navigation State
  const [activeView, setActiveView] = useState("dashboard");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Authentication mode (login vs register)
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [showPassword, setShowPassword] = useState(false);

  // Form states for login/register
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authSuccess, setAuthSuccess] = useState("");

  // Theme State
  const [theme, setTheme] = useState<"light" | "dark">("dark");

  // Floating widgets toggles
  const [showPomodoro, setShowPomodoro] = useState(false);
  const [showVoice, setShowVoice] = useState(false);

  // External task selector state (to link views together)
  const [selectedTaskExternal, setSelectedTaskExternal] = useState<Task | null>(null);

  // Toast / System Notifications State
  const [toasts, setToasts] = useState<{ id: string; message: string; type: "success" | "info" | "achievement" }[]>([]);

  // Category task adding for Kanban/Calendar integration
  const [taskModalDefaultDate, setTaskModalDefaultDate] = useState<string | null>(null);
  const [taskModalDefaultStatus, setTaskModalDefaultStatus] = useState<TaskStatus | null>(null);
  const [taskModalDefaultProgress, setTaskModalDefaultProgress] = useState<number | null>(null);

  // Trigger local state notification alerts
  const showToast = (message: string, type: "success" | "info" | "achievement" = "info") => {
    const id = `toast-${crypto.randomUUID()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  // ------------------------------------
  // AUTHENTICATION EFFECTS & LOADS
  // ------------------------------------

  const handleFetchUserProfile = async (authToken: string) => {
    try {
      const res = await fetch("/api/user/profile", {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      if (res.ok) {
        const profileData = await res.json();
        setUser(profileData);
        // Set dynamic theme class directly on the HTML root
        const userTheme = profileData.settings?.theme || "dark";
        setTheme(userTheme);
        applyThemeClass(userTheme);
      } else {
        // Stale or expired token
        handleLogout();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleFetchTasks = async () => {
    if (!token) return;
    try {
      const res = await fetch("/api/tasks", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        const list = await res.json();
        setTasks(list);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleFetchCategories = async () => {
    if (!token) return;
    try {
      const res = await fetch("/api/categories", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        const list = await res.json();
        setCategories(list);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleFetchLogs = async () => {
    if (!token) return;
    try {
      const res = await fetch("/api/logs", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        const list = await res.json();
        setLogs(list);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Sync state data on load
  useEffect(() => {
    if (token) {
      handleFetchUserProfile(token);
      handleFetchTasks();
      handleFetchCategories();
      handleFetchLogs();
    }
  }, [token]);

  // Apply visual theme to standard document
  const applyThemeClass = (currentTheme: "light" | "dark") => {
    if (currentTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  const handleThemeToggle = (newTheme: "light" | "dark") => {
    setTheme(newTheme);
    applyThemeClass(newTheme);
  };

  // Keyboard Shortcuts handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is writing in inputs or textareas
      const activeEl = document.activeElement?.tagName;
      if (activeEl === "INPUT" || activeEl === "TEXTAREA" || activeEl === "SELECT") {
        return;
      }

      if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        setActiveView("tasks");
        // Open empty modal by clicking the button
        setTimeout(() => {
          document.getElementById("btn-create-task")?.click();
        }, 50);
      } else if (e.key.toLowerCase() === "s") {
        e.preventDefault();
        setActiveView("tasks");
        setTimeout(() => {
          document.getElementById("task-search-input")?.focus();
        }, 50);
      } else if (e.key.toLowerCase() === "p") {
        e.preventDefault();
        setShowPomodoro((p) => !p);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Login handler
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthSuccess("");

    if (!authEmail.trim() || !authPassword) {
      setAuthError("Email and Password are required.");
      return;
    }

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: authEmail, password: authPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem("token", data.token);
        setToken(data.token);
        setAuthSuccess("Successfully authorized!");
        showToast("Welcome back! Loading profile...", "success");
      } else {
        setAuthError(data.error || "Login authorization failed.");
      }
    } catch (err: any) {
      setAuthError(err.message || "An error occurred during authentication.");
    }
  };

  // Registration handler
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthSuccess("");

    if (!authName.trim() || !authEmail.trim() || !authPassword) {
      setAuthError("Name, Email, and Password are required.");
      return;
    }

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: authName, email: authEmail, password: authPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem("token", data.token);
        setToken(data.token);
        setAuthSuccess("Account successfully registered!");
        showToast("Your ZenFocus account is ready!", "success");
      } else {
        setAuthError(data.error || "Registration failed.");
      }
    } catch (err: any) {
      setAuthError(err.message || "An error occurred during registration.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
    setTasks([]);
    setCategories([]);
    setLogs([]);
    showToast("Successfully logged out.", "info");
  };

  const handleVoiceAddTask = async (title: string, priority: Priority) => {
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          priority,
          category: "Personal",
          dueDate: new Date().toISOString().split("T")[0],
          dueTime: "12:00",
          status: "pending",
          progress: 0,
          notes: "",
          checklist: [],
          attachments: [],
          tags: ["voice"],
          recurring: { frequency: "none" },
        }),
      });
      const data = await res.json();
      if (res.ok) {
        handleFetchTasks();
        showToast("Voice task added successfully!", "success");
        if (data.xpAwarded && data.xpAwarded > 0) {
          handleXpAwarded(data.xpAwarded, data.levelUp, data.newLevel, data.unlockedAchievements || []);
        }
      } else {
        showToast(data.error || "Failed to add task via voice.", "info");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Handle XP increments and level-up awards visually
  const handleXpAwarded = (
    xp: number,
    levelUp: boolean,
    newLevel: number,
    unlockedAchievements: any[]
  ) => {
    showToast(`+${xp} XP Gained!`, "success");
    if (levelUp) {
      showToast(`🎉 Level Up! You are now level ${newLevel}!`, "achievement");
    }
    if (unlockedAchievements && unlockedAchievements.length > 0) {
      unlockedAchievements.forEach((ach) => {
        showToast(`🏆 Badge Unlocked: ${ach.title}!`, "achievement");
      });
    }
    // Refresh stats
    if (token) {
      handleFetchUserProfile(token);
      handleFetchLogs();
    }
  };

  // External task actions linking views together
  const handleSelectTaskExternal = (task: Task) => {
    setSelectedTaskExternal(task);
    setActiveView("tasks");
  };

  // Add default state settings for Kanban swimlane task creation
  const handleAddTaskWithStatus = (status: TaskStatus, progress: number) => {
    setTaskModalDefaultStatus(status);
    setTaskModalDefaultProgress(progress);
    setTaskModalDefaultDate(null);
    setActiveView("tasks");
    setTimeout(() => {
      document.getElementById("btn-create-task")?.click();
    }, 50);
  };

  // Add default state settings for Calendar dates task creation
  const handleAddTaskOnDate = (dateStr: string) => {
    setTaskModalDefaultDate(dateStr);
    setTaskModalDefaultStatus(null);
    setTaskModalDefaultProgress(null);
    setActiveView("tasks");
    setTimeout(() => {
      document.getElementById("btn-create-task")?.click();
    }, 50);
  };

  // ------------------------------------
  // AUTH VIEW RENDERING (LOGIN / REGISTER)
  // ------------------------------------
  if (!token) {
    return (
      <div className="min-h-screen bg-gray-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden font-sans">
        {/* Subtle decorative glowing backdrops */}
        <div className="absolute top-1/4 left-1/4 w-80 h-80 rounded-full bg-blue-600/10 blur-[120px]" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-indigo-600/10 blur-[120px]" />

        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center z-10 space-y-2">
          <div className="mx-auto w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center text-white font-black text-xl shadow-lg">
            Z
          </div>
          <h2 className="text-2xl font-black text-white tracking-tight">
            {authMode === "login" ? "Welcome back to ZenFocus" : "Create your ZenFocus Account"}
          </h2>
          <p className="text-xs text-gray-400">
            {authMode === "login" ? "Log in to track priorities and earn XP." : "Join the gamified modern task scheduler."}
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md z-10 px-4">
          <div className="bg-gray-900 border border-gray-800 py-8 px-6 shadow-xl rounded-2xl sm:px-10 space-y-6">
            <form onSubmit={authMode === "login" ? handleLogin : handleRegister} className="space-y-4">
              {authMode === "register" && (
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Your Name</label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="Enter full name"
                    className="w-full text-xs font-semibold bg-gray-800 text-white placeholder-gray-500 rounded-xl px-4 py-2.5 border-none focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Email Address</label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full text-xs font-semibold bg-gray-800 text-white placeholder-gray-500 rounded-xl px-4 py-2.5 border-none focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Password</label>
                <div className="relative flex items-center">
                  <input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full text-xs font-semibold bg-gray-800 text-white placeholder-gray-500 rounded-xl pl-4 pr-10 py-2.5 border-none focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 text-gray-400 hover:text-white transition"
                  >
                    {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>

              {authError && (
                <div className="p-3 bg-red-600/10 border border-red-600/20 rounded-xl text-red-500 text-[11px] font-bold text-center">
                  {authError}
                </div>
              )}

              {authSuccess && (
                <div className="p-3 bg-green-600/10 border border-green-600/20 rounded-xl text-green-500 text-[11px] font-bold text-center">
                  {authSuccess}
                </div>
              )}

              <button
                type="submit"
                id="auth-submit-btn"
                className="w-full text-center py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-md"
              >
                {authMode === "login" ? "Authorize Sign In" : "Register and Launch"}
              </button>
            </form>

            <div className="border-t border-gray-800 pt-4 text-center">
              <button
                type="button"
                id="auth-toggle-mode-btn"
                onClick={() => {
                  setAuthMode(authMode === "login" ? "register" : "login");
                  setAuthError("");
                  setAuthSuccess("");
                }}
                className="text-xs text-blue-500 hover:underline"
              >
                {authMode === "login" ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Navigation Items Sidebar config
  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "tasks", label: "Tasks", icon: CheckSquare },
    { id: "google-tasks", label: "Google Tasks", icon: ListTodo },
    { id: "calendar", label: "Calendar", icon: CalendarDays },
    { id: "kanban", label: "Kanban", icon: Columns4 },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "settings", label: "Settings", icon: Settings },
    { id: "profile", label: "Profile", icon: UserCircle2 },
    { id: "help", label: "Help & Docs", icon: HelpCircle },
  ];

  return (
    <div className="min-h-screen flex bg-gray-50 dark:bg-gray-950 font-sans text-gray-800 dark:text-gray-100 transition-colors duration-200">
      {/* Toast Alert Notifications System overlay */}
      <div className="fixed top-4 right-4 z-50 space-y-2 pointer-events-none max-w-sm">
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, x: 50, y: -10 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, x: 50 }}
            className={`p-3.5 rounded-xl shadow-lg border text-xs font-bold pointer-events-auto flex items-center gap-2.5 ${
              t.type === "success"
                ? "bg-green-500/10 border-green-500/20 text-green-600 dark:text-green-400"
                : t.type === "achievement"
                ? "bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400"
                : "bg-blue-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400"
            }`}
          >
            <Sparkles size={14} className="animate-pulse flex-shrink-0" />
            <span>{t.message}</span>
          </motion.div>
        ))}
      </div>

      {/* SIDEBAR NAVIGATION PANEL */}
      <aside
        className={`${
          isSidebarCollapsed ? "w-16" : "w-64"
        } hidden md:flex border-r border-gray-150 dark:border-gray-900 bg-white dark:bg-gray-900 transition-all duration-300 flex-col justify-between select-none`}
      >
        <div>
          {/* Logo Brand Header */}
          <div className="h-16 flex items-center justify-between px-4 border-b border-gray-100 dark:border-gray-900">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-black text-sm shadow-md">
                Z
              </div>
              {!isSidebarCollapsed && (
                <span className="font-extrabold text-sm tracking-tight text-gray-900 dark:text-white truncate">
                  ZenFocus
                </span>
              )}
            </div>

            <button
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 transition"
              title={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {isSidebarCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
            </button>
          </div>

          {/* User gamified visual indicators directly inside sidebar */}
          {user && !isSidebarCollapsed && (
            <div className="p-4 border-b border-gray-100 dark:border-gray-900 bg-gray-50/50 dark:bg-gray-950/20">
              <div className="flex items-center gap-3">
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt="avatar" className="w-9 h-9 rounded-full object-cover border border-gray-200 dark:border-gray-800" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-blue-100 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-gray-200 dark:border-gray-850">
                    <UserCircle2 size={18} />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-gray-800 dark:text-gray-100 truncate">{user.name}</p>
                  <p className="text-[10px] text-gray-400 truncate">Level {user.level} Planner</p>
                </div>
              </div>

              {/* Mini XP progress bar */}
              <div className="mt-3.5">
                <div className="flex justify-between text-[9px] mb-1 font-bold">
                  <span className="text-gray-400">XP Streak</span>
                  <span className="text-gray-500 dark:text-gray-400">{user.xp} XP</span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-800 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-blue-600 h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.round((user.xp % 100)))}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Links Grid */}
          <nav className="p-2.5 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;

              return (
                <button
                  key={item.id}
                  id={`nav-link-${item.id}`}
                  onClick={() => setActiveView(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition font-bold text-xs cursor-pointer ${
                    isActive
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white"
                  }`}
                >
                  <Icon size={16} className="flex-shrink-0" />
                  {!isSidebarCollapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar bottom utils (theme triggers and logouts) */}
        <div className="p-2.5 border-t border-gray-100 dark:border-gray-900 space-y-1">
          {/* Quick Floating toggle hooks */}
          <div className="flex flex-col gap-1">
            <button
              onClick={() => setShowPomodoro((p) => !p)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition font-bold text-xs cursor-pointer ${
                showPomodoro
                  ? "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                  : "text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
              }`}
            >
              <Clock size={16} className="flex-shrink-0" />
              {!isSidebarCollapsed && <span className="truncate">Pomodoro Timer</span>}
            </button>

            <button
              onClick={() => setShowVoice((v) => !v)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition font-bold text-xs cursor-pointer ${
                showVoice
                  ? "bg-purple-500/10 text-purple-600 border border-purple-500/20"
                  : "text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
              }`}
            >
              <Mic size={16} className="flex-shrink-0" />
              {!isSidebarCollapsed && <span className="truncate">Voice Dictation</span>}
            </button>
          </div>

          <div className="border-t border-gray-50 dark:border-gray-850 my-1 pt-1" />

          {/* Theme switcher */}
          <button
            onClick={() => handleThemeToggle(theme === "light" ? "dark" : "light")}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition font-bold text-xs cursor-pointer"
          >
            {theme === "light" ? (
              <>
                <Moon size={16} />
                {!isSidebarCollapsed && <span className="truncate">Dark Mode</span>}
              </>
            ) : (
              <>
                <Sun size={16} />
                {!isSidebarCollapsed && <span className="truncate">Light Mode</span>}
              </>
            )}
          </button>

          {/* Logout */}
          <button
            id="sidebar-logout-btn"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition font-bold text-xs cursor-pointer"
          >
            <LogOut size={16} />
            {!isSidebarCollapsed && <span className="truncate">Logout Session</span>}
          </button>
        </div>
      </aside>

       {/* MAIN VIEW CONTENT SCREEN */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Top Header navbar with quick controls */}
        <header className="h-16 border-b border-gray-150 dark:border-gray-900 bg-white dark:bg-gray-900 px-4 md:px-6 flex items-center justify-between flex-shrink-0 select-none">
          <div className="flex items-center gap-2">
            {/* Mobile friendly header brand logo */}
            <span className="md:hidden font-extrabold text-sm tracking-tight text-gray-900 dark:text-white mr-2">
              ZenFocus
            </span>
            <span className="hidden md:inline text-xs text-gray-400 dark:text-gray-500 font-semibold uppercase tracking-wider font-mono">
              Status: Connected (UTC)
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* XP and Streak badge */}
            {user && (
              <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-850 px-2.5 py-1.5 rounded-xl text-[10px] sm:text-xs font-bold">
                <span className="text-orange-500 flex items-center gap-0.5 font-extrabold">
                  <Flame size={12} className="fill-orange-500" />
                  {user.streak}d
                </span>
                <span className="text-gray-300">|</span>
                <span className="text-blue-500 font-black">Lvl {user.level}</span>
              </div>
            )}
          </div>
        </header>

        {/* View Component Wrapper Router Container */}
        <div className="flex-1 p-4 md:p-6 pb-24 md:pb-6 relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
              className="h-full"
            >
              {activeView === "dashboard" && (
                <DashboardView
                  user={user}
                  tasks={tasks}
                  logs={logs}
                  onViewChange={setActiveView}
                  onSelectTask={handleSelectTaskExternal}
                />
              )}

              {activeView === "tasks" && (
                <TasksView
                  token={token}
                  tasks={tasks}
                  categories={categories}
                  onRefreshTasks={handleFetchTasks}
                  onRefreshCategories={handleFetchCategories}
                  onXpAwarded={handleXpAwarded}
                  selectedTaskExternal={selectedTaskExternal}
                  onClearSelectedTaskExternal={() => setSelectedTaskExternal(null)}
                />
              )}

              {activeView === "google-tasks" && (
                <GoogleTasksView
                  token={token}
                  categories={categories}
                  onRefreshLocalTasks={handleFetchTasks}
                  onXpAwarded={handleXpAwarded}
                />
              )}

              {activeView === "calendar" && (
                <CalendarView
                  tasks={tasks}
                  categories={categories}
                  onSelectTask={handleSelectTaskExternal}
                  onAddTaskOnDate={handleAddTaskOnDate}
                />
              )}

              {activeView === "kanban" && (
                <KanbanView
                  token={token}
                  tasks={tasks}
                  categories={categories}
                  onRefreshTasks={handleFetchTasks}
                  onSelectTask={handleSelectTaskExternal}
                  onAddTaskWithStatus={handleAddTaskWithStatus}
                />
              )}

              {activeView === "analytics" && (
                <AnalyticsView user={user} tasks={tasks} categories={categories} />
              )}

              {activeView === "settings" && (
                <SettingsView
                  token={token}
                  user={user}
                  onRefreshUser={() => handleFetchUserProfile(token)}
                  onThemeToggle={handleThemeToggle}
                />
              )}

              {activeView === "profile" && (
                <ProfileView
                  token={token}
                  user={user}
                  onRefreshUser={() => handleFetchUserProfile(token)}
                  onLogout={handleLogout}
                />
              )}

              {activeView === "help" && <HelpView />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* FLOATING COLLAPSED POMODORO WIDGET */}
      <AnimatePresence>
        {showPomodoro && (
          <div className="fixed bottom-4 right-4 z-40 relative">
            <button
              onClick={() => setShowPomodoro(false)}
              className="absolute top-4 right-4 z-50 text-xs text-gray-400 hover:text-gray-650 dark:hover:text-white font-bold"
            >
              ✕
            </button>
            <PomodoroTimer
              token={token}
              onXpAwarded={handleXpAwarded}
            />
          </div>
        )}
      </AnimatePresence>

      {/* FLOATING COLLAPSED VOICE DICTATION WIDGET */}
      <AnimatePresence>
        {showVoice && (
          <div className="fixed bottom-4 right-4 z-40 mr-80 relative">
            <button
               onClick={() => setShowVoice(false)}
               className="absolute top-4 right-4 z-50 text-xs text-gray-400 hover:text-gray-650 dark:hover:text-white font-bold"
            >
               ✕
            </button>
            <VoiceInput
               onAddTask={handleVoiceAddTask}
            />
          </div>
        )}
      </AnimatePresence>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-gray-900 border-t border-gray-150 dark:border-gray-800 flex justify-around py-2.5">
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id)}
              className={`flex flex-col items-center gap-1 text-[10px] font-bold cursor-pointer transition-colors ${
                isActive ? "text-blue-600 dark:text-blue-400" : "text-gray-400"
              }`}
            >
              <Icon size={18} />
              <span className="truncate max-w-[56px] text-[9px]">{item.label.split(" ")[0]}</span>
            </button>
          );
        })}
        {/* Profile page toggle as the last button */}
        <button
          onClick={() => setActiveView("profile")}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold cursor-pointer transition-colors ${
            activeView === "profile" ? "text-blue-600 dark:text-blue-400" : "text-gray-400"
          }`}
        >
          <UserCircle2 size={18} />
          <span className="text-[9px]">Profile</span>
        </button>
      </nav>
    </div>
  );
}
