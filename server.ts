/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

// Enable JSON bodies with limit for Base64 image attachments
app.use(express.json({ limit: "50mb" }));

// Initialize Gemini Client with fallback
let ai: GoogleGenAI | null = null;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

if (GEMINI_API_KEY && GEMINI_API_KEY !== "MY_GEMINI_API_KEY" && GEMINI_API_KEY.trim() !== "") {
  try {
    ai = new GoogleGenAI({
      apiKey: GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    console.log("Gemini API initialized successfully.");
  } catch (err) {
    console.error("Failed to initialize Gemini API:", err);
  }
} else {
  console.log("Gemini API key not found. Server running in developer sandbox mode (AI suggestions will use robust fallbacks).");
}

// Database Helpers
const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

interface Database {
  users: any[];
  tasks: any[];
  categories: any[];
  activityLogs: any[];
}

function initDb(): Database {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const defaultDb: Database = {
      users: [],
      tasks: [],
      categories: [
        // Default categories that will copy to new users
        { id: "cat-personal", userId: "all", name: "Personal", color: "#3B82F6", isCustom: false },
        { id: "cat-work", userId: "all", name: "Work", color: "#EF4444", isCustom: false },
        { id: "cat-study", userId: "all", name: "Study", color: "#10B981", isCustom: false },
        { id: "cat-finance", userId: "all", name: "Finance", color: "#F59E0B", isCustom: false },
        { id: "cat-health", userId: "all", name: "Health", color: "#EC4899", isCustom: false },
        { id: "cat-home", userId: "all", name: "Home", color: "#8B5CF6", isCustom: false },
      ],
      activityLogs: [],
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultDb, null, 2), "utf8");
    return defaultDb;
  }
  try {
    const content = fs.readFileSync(DB_FILE, "utf8");
    return JSON.parse(content);
  } catch (e) {
    return { users: [], tasks: [], categories: [], activityLogs: [] };
  }
}

function saveDb(db: Database) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
}

// Security Configuration
const JWT_SECRET = process.env.JWT_SECRET || "modern-todo-secret-key-2026-secure";

// Cryptographically secure password hashing (PBKDF2)
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  try {
    const [salt, originalHash] = stored.split(":");
    if (!salt || !originalHash) return false;
    const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
    return hash === originalHash;
  } catch (err) {
    return false;
  }
}

// Light custom JWT sign/verify using built-in crypto (no native module compile failures)
function signToken(payload: any, expiresInSeconds: number = 86400): string {
  const header = { alg: "HS256", typ: "JWT" };
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
  const fullPayload = { ...payload, exp };

  const base64UrlHeader = Buffer.from(JSON.stringify(header)).toString("base64url");
  const base64UrlPayload = Buffer.from(JSON.stringify(fullPayload)).toString("base64url");

  const signature = crypto
    .createHmac("sha256", JWT_SECRET)
    .update(`${base64UrlHeader}.${base64UrlPayload}`)
    .digest("base64url");

  return `${base64UrlHeader}.${base64UrlPayload}.${signature}`;
}

function verifyToken(token: string): any {
  try {
    const [headerB64, payloadB64, signature] = token.split(".");
    if (!headerB64 || !payloadB64 || !signature) return null;

    const expectedSignature = crypto
      .createHmac("sha256", JWT_SECRET)
      .update(`${headerB64}.${payloadB64}`)
      .digest("base64url");

    if (signature !== expectedSignature) return null;

    const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString());
    if (payload.exp && Date.now() / 1000 > payload.exp) return null; // Token expired

    return payload;
  } catch (e) {
    return null;
  }
}

// Auth Middleware
function authenticateToken(req: any, res: any, next: any) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Access token required" });
  }

  const payload = verifyToken(token);
  if (!payload) {
    return res.status(403).json({ error: "Invalid or expired session token" });
  }

  req.user = payload;
  next();
}

// Log actions
function logActivity(userId: string, action: string, details: string) {
  const db = initDb();
  const newLog = {
    id: `log-${crypto.randomUUID()}`,
    userId,
    action,
    details,
    timestamp: new Date().toISOString(),
  };
  db.activityLogs.unshift(newLog);
  // Keep last 150 logs per user
  const userLogs = db.activityLogs.filter((l) => l.userId === userId);
  if (userLogs.length > 150) {
    const excessLogs = userLogs.slice(150);
    const excessIds = new Set(excessLogs.map((l) => l.id));
    db.activityLogs = db.activityLogs.filter((l) => !excessIds.has(l.id));
  }
  saveDb(db);
}

// Gamification helper: award XP and trigger achievements checking
function awardXp(userId: string, xpAmount: number, details: string, dbInstance?: Database): { xpAwarded: number; levelUp: boolean; newLevel: number } {
  const db = dbInstance || initDb();
  const user = db.users.find((u) => u.id === userId);
  let levelUp = false;
  let newLevel = user ? user.level : 1;

  if (user) {
    user.xp += xpAmount;
    // Level formula: level = floor(sqrt(xp / 100)) + 1
    const calculatedLevel = Math.floor(Math.sqrt(user.xp / 100)) + 1;
    if (calculatedLevel > user.level) {
      levelUp = true;
      user.level = calculatedLevel;
      newLevel = calculatedLevel;
      logActivity(userId, "level_up", `Leveled up to Level ${newLevel}!`);
    }
    if (!dbInstance) saveDb(db);
  }
  return { xpAwarded: xpAmount, levelUp, newLevel };
}

// Default achievements definitions
const DEFAULT_ACHIEVEMENTS = [
  { id: "ach-1", title: "First Step", description: "Complete your first task", iconName: "CheckCircle", xpValue: 50, requirementType: "tasks_completed", requirementValue: 1 },
  { id: "ach-2", title: "Super Organizer", description: "Complete 10 tasks", iconName: "Award", xpValue: 150, requirementType: "tasks_completed", requirementValue: 10 },
  { id: "ach-3", title: "Productivity Master", description: "Complete 50 tasks", iconName: "Zap", xpValue: 500, requirementType: "tasks_completed", requirementValue: 50 },
  { id: "ach-4", title: "Consistency Champion", description: "Achieve a 5-day streak", iconName: "Flame", xpValue: 200, requirementType: "streak_reached", requirementValue: 5 },
  { id: "ach-5", title: "Unstoppable", description: "Achieve a 15-day streak", iconName: "FlameKindling", xpValue: 600, requirementType: "streak_reached", requirementValue: 15 },
  { id: "ach-6", title: "Zen Focus", description: "Complete 5 Pomodoro sessions", iconName: "Timer", xpValue: 150, requirementType: "pomodoros_completed", requirementValue: 5 },
  { id: "ach-7", title: "Level Elite", description: "Reach Level 5", iconName: "ShieldAlert", xpValue: 300, requirementType: "level_reached", requirementValue: 5 },
];

// Helper to check and unlock achievements
function checkAchievements(userId: string): any[] {
  const db = initDb();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return [];

  const completedTasksCount = db.tasks.filter((t) => t.userId === userId && t.status === "completed").length;
  // Fallback count logs for Pomodoros
  const pomodorosCompletedCount = db.activityLogs.filter((l) => l.userId === userId && l.action === "pomodoro_completed").length;

  const unlockedAchievements: any[] = [];

  // Initialize unlocked achievements if they do not exist
  if (!user.achievements) {
    user.achievements = [];
  }

  for (const achDef of DEFAULT_ACHIEVEMENTS) {
    const alreadyUnlocked = user.achievements.find((a: any) => a.id === achDef.id);
    if (alreadyUnlocked) continue;

    let qualifies = false;
    if (achDef.requirementType === "tasks_completed" && completedTasksCount >= achDef.requirementValue) {
      qualifies = true;
    } else if (achDef.requirementType === "streak_reached" && user.streak >= achDef.requirementValue) {
      qualifies = true;
    } else if (achDef.requirementType === "pomodoros_completed" && pomodorosCompletedCount >= achDef.requirementValue) {
      qualifies = true;
    } else if (achDef.requirementType === "level_reached" && user.level >= achDef.requirementValue) {
      qualifies = true;
    }

    if (qualifies) {
      const unlocked = {
        id: achDef.id,
        title: achDef.title,
        description: achDef.description,
        iconName: achDef.iconName,
        xpValue: achDef.xpValue,
        unlockedAt: new Date().toISOString(),
      };
      user.achievements.push(unlocked);
      unlockedAchievements.push(unlocked);

      // Award XP
      user.xp += achDef.xpValue;
      logActivity(userId, "achievement_unlocked", `Unlocked achievement "${achDef.title}"! (+${achDef.xpValue} XP)`);
    }
  }

  // Recalculate levels
  const calculatedLevel = Math.floor(Math.sqrt(user.xp / 100)) + 1;
  if (calculatedLevel > user.level) {
    user.level = calculatedLevel;
    logActivity(userId, "level_up", `Leveled up to Level ${calculatedLevel}!`);
  }

  saveDb(db);
  return unlockedAchievements;
}

// ----------------------
// API ROUTES
// ----------------------

// Auth - Register
app.post("/api/register", (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email, and password are required" });
    }

    const db = initDb();
    const existingUser = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (existingUser) {
      return res.status(400).json({ error: "Email already registered" });
    }

    const userId = `user-${crypto.randomUUID()}`;
    const passwordHash = hashPassword(password);

    const newUser = {
      id: userId,
      name,
      email: email.toLowerCase(),
      passwordHash,
      xp: 0,
      level: 1,
      streak: 1, // Start with 1-day streak
      lastActiveDate: new Date().toISOString().split("T")[0],
      createdAt: new Date().toISOString(),
      settings: {
        theme: "light",
        language: "en",
        timeZone: "UTC",
        notificationPreferences: {
          email: true,
          browser: true,
          reminderTimeMinutes: 15,
        },
        defaultCategory: "Personal",
        defaultPriority: "medium",
        dateFormat: "YYYY-MM-DD",
        timeFormat: "12h",
      },
      achievements: [],
    };

    db.users.push(newUser);
    saveDb(db);

    logActivity(userId, "register", "Account successfully created");

    // Generate Tokens
    const token = signToken({ id: userId, email: newUser.email, name: newUser.name });

    res.status(201).json({
      token,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        xp: newUser.xp,
        level: newUser.level,
        streak: newUser.streak,
        settings: newUser.settings,
        achievements: newUser.achievements,
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Registration failed" });
  }
});

// Auth - Login
app.post("/api/login", (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const db = initDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    // Update streak if consecutive day
    const todayStr = new Date().toISOString().split("T")[0];
    const lastActiveStr = user.lastActiveDate ? user.lastActiveDate.split("T")[0] : "";

    if (lastActiveStr) {
      const lastActive = new Date(lastActiveStr);
      const today = new Date(todayStr);
      const diffTime = Math.abs(today.getTime() - lastActive.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        user.streak += 1;
        awardXp(user.id, 20, "Daily login streak active!", db);
      } else if (diffDays > 1) {
        user.streak = 1; // Reset streak
      }
    } else {
      user.streak = 1;
    }
    user.lastActiveDate = new Date().toISOString();
    saveDb(db);

    logActivity(user.id, "login", "Logged in successfully");

    const token = signToken({ id: user.id, email: user.email, name: user.name });

    // Auto-check achievements
    checkAchievements(user.id);

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        xp: user.xp,
        level: user.level,
        streak: user.streak,
        settings: user.settings,
        achievements: user.achievements || [],
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Login failed" });
  }
});

// User profile API
app.get("/api/profile", authenticateToken, (req: any, res) => {
  const db = initDb();
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: "User not found" });

  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
    xp: user.xp,
    level: user.level,
    streak: user.streak,
    settings: user.settings,
    achievements: user.achievements || [],
  });
});

app.put("/api/profile", authenticateToken, (req: any, res) => {
  const { name, avatarUrl, settings } = req.body;
  const db = initDb();
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: "User not found" });

  if (name) user.name = name;
  if (avatarUrl !== undefined) user.avatarUrl = avatarUrl;
  if (settings) user.settings = { ...user.settings, ...settings };

  saveDb(db);
  logActivity(user.id, "profile_update", "Updated profile settings");

  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
    xp: user.xp,
    level: user.level,
    streak: user.streak,
    settings: user.settings,
    achievements: user.achievements || [],
  });
});

app.post("/api/profile/change-password", authenticateToken, (req: any, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: "Current and new passwords are required" });
  }

  const db = initDb();
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: "User not found" });

  if (!verifyPassword(currentPassword, user.passwordHash)) {
    return res.status(400).json({ error: "Invalid current password" });
  }

  user.passwordHash = hashPassword(newPassword);
  saveDb(db);
  logActivity(user.id, "password_change", "Successfully changed password");

  res.json({ success: true, message: "Password updated successfully" });
});

app.delete("/api/profile", authenticateToken, (req: any, res) => {
  const db = initDb();
  db.users = db.users.filter((u) => u.id !== req.user.id);
  db.tasks = db.tasks.filter((t) => t.userId !== req.user.id);
  db.categories = db.categories.filter((c) => c.userId !== req.user.id);
  db.activityLogs = db.activityLogs.filter((l) => l.userId !== req.user.id);
  saveDb(db);

  res.json({ success: true, message: "Account deleted permanently" });
});

// Categories Endpoints
app.get("/api/categories", authenticateToken, (req: any, res) => {
  const db = initDb();
  // Filter for global categories + user custom categories
  const userCats = db.categories.filter((c) => c.userId === "all" || c.userId === req.user.id);
  res.json(userCats);
});

app.post("/api/categories", authenticateToken, (req: any, res) => {
  const { name, color } = req.body;
  if (!name || !color) {
    return res.status(400).json({ error: "Category name and color are required" });
  }

  const db = initDb();
  const existing = db.categories.find(
    (c) => (c.userId === "all" || c.userId === req.user.id) && c.name.toLowerCase() === name.toLowerCase()
  );
  if (existing) {
    return res.status(400).json({ error: "Category name already exists" });
  }

  const newCat = {
    id: `cat-${crypto.randomUUID()}`,
    userId: req.user.id,
    name,
    color,
    isCustom: true,
  };

  db.categories.push(newCat);
  saveDb(db);
  logActivity(req.user.id, "category_created", `Created category "${name}"`);

  res.status(201).json(newCat);
});

// Tasks Endpoints (CRUD)
app.get("/api/tasks", authenticateToken, (req: any, res) => {
  const db = initDb();
  let userTasks = db.tasks.filter((t) => t.userId === req.user.id);

  // Apply Search & Filters if present
  const { search, category, priority, status, isArchived, sort, dueDate } = req.query;

  if (search) {
    const s = String(search).toLowerCase();
    userTasks = userTasks.filter(
      (t) =>
        t.title.toLowerCase().includes(s) ||
        t.description.toLowerCase().includes(s) ||
        t.tags.some((tag: string) => tag.toLowerCase().includes(s))
    );
  }

  if (category) {
    userTasks = userTasks.filter((t) => t.category.toLowerCase() === String(category).toLowerCase());
  }

  if (priority) {
    userTasks = userTasks.filter((t) => t.priority.toLowerCase() === String(priority).toLowerCase());
  }

  if (status) {
    userTasks = userTasks.filter((t) => t.status === status);
  }

  if (isArchived !== undefined) {
    const archivedBool = isArchived === "true";
    userTasks = userTasks.filter((t) => t.isArchived === archivedBool);
  } else {
    // Default exclude archived unless requested
    userTasks = userTasks.filter((t) => !t.isArchived);
  }

  if (dueDate) {
    userTasks = userTasks.filter((t) => t.dueDate === dueDate);
  }

  // Sort
  if (sort) {
    if (sort === "dueDate_asc") {
      userTasks.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
    } else if (sort === "dueDate_desc") {
      userTasks.sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime());
    } else if (sort === "created_desc") {
      userTasks.sort((a, b) => new Date(b.createdDate).getTime() - new Date(a.createdDate).getTime());
    } else if (sort === "priority_desc") {
      const priorityMap: any = { low: 0, medium: 1, high: 2, urgent: 3 };
      userTasks.sort((a, b) => priorityMap[b.priority] - priorityMap[a.priority]);
    } else if (sort === "title_asc") {
      userTasks.sort((a, b) => a.title.localeCompare(b.title));
    }
  } else {
    // Default sorting: pinned first, then newest
    userTasks.sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return new Date(b.createdDate).getTime() - new Date(a.createdDate).getTime();
    });
  }

  res.json(userTasks);
});

app.post("/api/tasks", authenticateToken, (req: any, res) => {
  try {
    const taskData = req.body;
    if (!taskData.title) {
      return res.status(400).json({ error: "Task title is required" });
    }

    const db = initDb();
    const taskId = `task-${crypto.randomUUID()}`;

    const newTask = {
      id: taskId,
      userId: req.user.id,
      title: taskData.title,
      description: taskData.description || "",
      category: taskData.category || "Personal",
      priority: taskData.priority || "medium",
      dueDate: taskData.dueDate || new Date().toISOString().split("T")[0],
      dueTime: taskData.dueTime || "12:00",
      status: taskData.status || "pending",
      progress: taskData.progress || 0,
      tags: taskData.tags || [],
      notes: taskData.notes || "",
      checklist: taskData.checklist || [],
      estimatedTime: Number(taskData.estimatedTime) || 0,
      actualTime: Number(taskData.actualTime) || 0,
      isPinned: !!taskData.isPinned,
      isImportant: !!taskData.isImportant,
      isArchived: false,
      recurring: taskData.recurring || { frequency: "none" },
      attachments: taskData.attachments || [],
      createdDate: new Date().toISOString(),
      updatedDate: new Date().toISOString(),
    };

    db.tasks.push(newTask);
    saveDb(db);

    logActivity(req.user.id, "task_created", `Created task "${newTask.title}"`);
    const xpReward = awardXp(req.user.id, 10, "Created task", db);
    const unlocked = checkAchievements(req.user.id);

    res.status(201).json({
      task: newTask,
      xpAwarded: xpReward.xpAwarded,
      levelUp: xpReward.levelUp,
      newLevel: xpReward.newLevel,
      unlockedAchievements: unlocked,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to create task" });
  }
});

app.put("/api/tasks/:id", authenticateToken, (req: any, res) => {
  try {
    const { id } = req.params;
    const taskData = req.body;

    const db = initDb();
    const taskIndex = db.tasks.findIndex((t) => t.id === id && t.userId === req.user.id);

    if (taskIndex === -1) {
      return res.status(404).json({ error: "Task not found" });
    }

    const originalTask = db.tasks[taskIndex];
    let xpAwarded = 0;
    let levelUp = false;
    let newLevel = 1;

    // Check if task status was changed to completed
    const wasCompleted = originalTask.status === "completed";
    const isCompletedNow = taskData.status === "completed";

    const updatedTask = {
      ...originalTask,
      ...taskData,
      id: originalTask.id, // Immutable
      userId: originalTask.userId, // Immutable
      updatedDate: new Date().toISOString(),
    };

    db.tasks[taskIndex] = updatedTask;
    saveDb(db);

    logActivity(req.user.id, "task_updated", `Updated task "${updatedTask.title}"`);

    if (!wasCompleted && isCompletedNow) {
      const reward = awardXp(req.user.id, 30, `Completed task: ${updatedTask.title}`, db);
      xpAwarded = reward.xpAwarded;
      levelUp = reward.levelUp;
      newLevel = reward.newLevel;
      logActivity(req.user.id, "task_completed", `Completed task "${updatedTask.title}"`);
    }

    const unlocked = checkAchievements(req.user.id);

    res.json({
      task: updatedTask,
      xpAwarded,
      levelUp,
      newLevel,
      unlockedAchievements: unlocked,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to update task" });
  }
});

app.delete("/api/tasks/:id", authenticateToken, (req: any, res) => {
  try {
    const { id } = req.params;
    const db = initDb();
    const taskIndex = db.tasks.findIndex((t) => t.id === id && t.userId === req.user.id);

    if (taskIndex === -1) {
      return res.status(404).json({ error: "Task not found" });
    }

    const title = db.tasks[taskIndex].title;
    db.tasks.splice(taskIndex, 1);
    saveDb(db);

    logActivity(req.user.id, "task_deleted", `Deleted task "${title}"`);

    res.json({ success: true, message: "Task deleted successfully" });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to delete task" });
  }
});

// Patch Task status, archived state, or pinned state directly
app.patch("/api/tasks/:id", authenticateToken, (req: any, res) => {
  try {
    const { id } = req.params;
    const patchData = req.body; // e.g. { status, isPinned, isImportant, isArchived, progress, actualTime }

    const db = initDb();
    const taskIndex = db.tasks.findIndex((t) => t.id === id && t.userId === req.user.id);

    if (taskIndex === -1) {
      return res.status(404).json({ error: "Task not found" });
    }

    const originalTask = db.tasks[taskIndex];
    const wasCompleted = originalTask.status === "completed";

    const updatedTask = {
      ...originalTask,
      ...patchData,
      updatedDate: new Date().toISOString(),
    };

    db.tasks[taskIndex] = updatedTask;
    saveDb(db);

    let xpAwarded = 0;
    let levelUp = false;
    let newLevel = 1;

    if (patchData.status !== undefined) {
      const isCompletedNow = patchData.status === "completed";
      if (!wasCompleted && isCompletedNow) {
        const reward = awardXp(req.user.id, 30, `Completed task: ${updatedTask.title}`, db);
        xpAwarded = reward.xpAwarded;
        levelUp = reward.levelUp;
        newLevel = reward.newLevel;
        logActivity(req.user.id, "task_completed", `Completed task "${updatedTask.title}"`);
      } else {
        logActivity(req.user.id, "task_status_changed", `Changed task "${updatedTask.title}" to ${patchData.status}`);
      }
    } else {
      logActivity(req.user.id, "task_patched", `Updated specific state of task "${updatedTask.title}"`);
    }

    const unlocked = checkAchievements(req.user.id);

    res.json({
      task: updatedTask,
      xpAwarded,
      levelUp,
      newLevel,
      unlockedAchievements: unlocked,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to patch task" });
  }
});

// Bulk Task Operations
app.post("/api/tasks/bulk", authenticateToken, (req: any, res) => {
  try {
    const { ids, action, value } = req.body; // action: 'delete' | 'complete' | 'archive' | 'category' | 'priority'
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: "List of task IDs is required" });
    }

    const db = initDb();
    let affectedCount = 0;
    let xpAwarded = 0;

    if (action === "delete") {
      db.tasks = db.tasks.filter((t) => !(t.userId === req.user.id && ids.includes(t.id)));
      affectedCount = ids.length;
      logActivity(req.user.id, "bulk_delete", `Deleted ${ids.length} tasks in bulk`);
    } else {
      db.tasks.forEach((t) => {
        if (t.userId === req.user.id && ids.includes(t.id)) {
          affectedCount++;
          if (action === "complete") {
            const wasCompleted = t.status === "completed";
            t.status = "completed";
            t.progress = 100;
            if (!wasCompleted) {
              xpAwarded += 30;
            }
          } else if (action === "archive") {
            t.isArchived = value !== undefined ? !!value : true;
          } else if (action === "category") {
            t.category = value;
          } else if (action === "priority") {
            t.priority = value;
          }
          t.updatedDate = new Date().toISOString();
        }
      });

      if (xpAwarded > 0) {
        awardXp(req.user.id, xpAwarded, "Bulk task completions", db);
      }
      logActivity(req.user.id, `bulk_${action}`, `Performed bulk ${action} on ${affectedCount} tasks`);
    }

    saveDb(db);
    const unlocked = checkAchievements(req.user.id);

    res.json({
      success: true,
      affectedCount,
      xpAwarded,
      unlockedAchievements: unlocked,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to execute bulk action" });
  }
});

// Analytics Endpoints
app.get("/api/analytics", authenticateToken, (req: any, res) => {
  try {
    const db = initDb();
    const userTasks = db.tasks.filter((t) => t.userId === req.user.id);
    const userLogs = db.activityLogs.filter((l) => l.userId === req.user.id);
    const user = db.users.find((u) => u.id === req.user.id);

    const total = userTasks.length;
    const completed = userTasks.filter((t) => t.status === "completed").length;
    const pending = userTasks.filter((t) => t.status === "pending").length;
    const inProgress = userTasks.filter((t) => t.status === "in_progress").length;
    const cancelled = userTasks.filter((t) => t.status === "cancelled").length;
    const archived = userTasks.filter((t) => t.isArchived).length;

    // Overdue Calculation (dueDate earlier than today, and not completed/cancelled)
    const todayStr = new Date().toISOString().split("T")[0];
    const overdue = userTasks.filter(
      (t) => t.dueDate < todayStr && t.status !== "completed" && t.status !== "cancelled" && !t.isArchived
    ).length;

    // Today's Tasks
    const todaysTasks = userTasks.filter((t) => t.dueDate === todayStr && !t.isArchived).length;

    // Category Distribution
    const categoryCounts: any = {};
    userTasks.forEach((t) => {
      categoryCounts[t.category] = (categoryCounts[t.category] || 0) + 1;
    });

    // Priority Distribution
    const priorityCounts: any = { low: 0, medium: 0, high: 0, urgent: 0 };
    userTasks.forEach((t) => {
      if (priorityCounts[t.priority] !== undefined) {
        priorityCounts[t.priority]++;
      }
    });

    // Productivity Score = (Completed Tasks / Total Active Tasks) * 100 + Streaks weight
    let productivityScore = 0;
    const activeTasksCount = total - cancelled - archived;
    if (activeTasksCount > 0) {
      productivityScore = Math.round((completed / activeTasksCount) * 100);
    }
    // Add streak bonus up to max 100
    productivityScore = Math.min(100, productivityScore + (user ? user.streak * 2 : 0));

    // Daily Completion Rate for last 7 days
    const completionTrends: any[] = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dayStr = date.toISOString().split("T")[0];
      const completedOnDay = userTasks.filter(
        (t) => t.status === "completed" && t.updatedDate && t.updatedDate.split("T")[0] === dayStr
      ).length;
      const createdOnDay = userTasks.filter(
        (t) => t.createdDate && t.createdDate.split("T")[0] === dayStr
      ).length;

      completionTrends.push({
        date: dayStr,
        dayName: date.toLocaleDateString("en-US", { weekday: "short" }),
        completed: completedOnDay,
        created: createdOnDay,
      });
    }

    res.json({
      summary: {
        total,
        completed,
        pending,
        inProgress,
        cancelled,
        archived,
        overdue,
        todaysTasks,
        productivityScore,
        streak: user ? user.streak : 0,
        xp: user ? user.xp : 0,
        level: user ? user.level : 1,
      },
      categoryDistribution: Object.entries(categoryCounts).map(([name, count]) => ({ name, count })),
      priorityDistribution: Object.entries(priorityCounts).map(([name, count]) => ({ name, count })),
      completionTrends,
      recentActivity: userLogs.slice(0, 10),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to load analytics" });
  }
});

// Pomodoro Timer Endpoints (Tracks Pomodoro session completions)
app.post("/api/pomodoro", authenticateToken, (req: any, res) => {
  try {
    const { durationMinutes, taskId } = req.body;
    const db = initDb();

    // Reward XP for completing Pomodoro
    logActivity(req.user.id, "pomodoro_completed", `Completed a ${durationMinutes || 25}-minute Pomodoro session`);
    const xpReward = awardXp(req.user.id, 25, "Completed Pomodoro session", db);

    // If associated with task, log actualTime
    if (taskId) {
      const taskIndex = db.tasks.findIndex((t) => t.id === taskId && t.userId === req.user.id);
      if (taskIndex !== -1) {
        db.tasks[taskIndex].actualTime = (db.tasks[taskIndex].actualTime || 0) + (durationMinutes || 25);
        db.tasks[taskIndex].updatedDate = new Date().toISOString();
        logActivity(req.user.id, "task_time_tracked", `Tracked 25m focus time on "${db.tasks[taskIndex].title}"`);
      }
    }

    saveDb(db);
    const unlocked = checkAchievements(req.user.id);

    res.json({
      success: true,
      xpAwarded: xpReward.xpAwarded,
      levelUp: xpReward.levelUp,
      newLevel: xpReward.newLevel,
      unlockedAchievements: unlocked,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to track Pomodoro session" });
  }
});

// ----------------------
// AI POWERED SUGGESTIONS (Gemini Model Integration)
// ----------------------

// Endpoint 1: Suggest task breakdown checklist
app.post("/api/ai/suggest", authenticateToken, async (req: any, res) => {
  try {
    const { title, description } = req.body;
    if (!title) {
      return res.status(400).json({ error: "Task title is required for suggestions" });
    }

    // Logging AI request
    logActivity(req.user.id, "ai_query", `Requested AI breakdown for task: "${title}"`);

    // Check if Gemini API is active
    if (!ai) {
      // Robust Fallback Generation if API key is missing
      console.log("No Gemini API configured. Falling back to local pattern-matching generator.");
      const genericSuggestions = generateMockBreakdown(title, description);
      return res.json({ suggestions: genericSuggestions, isMock: true });
    }

    const prompt = `Break down the following to-do task into a practical, action-oriented, and high-fidelity list of sub-tasks (checklist items) that can be checked off one by one.
    
Task Title: "${title}"
Task Description: "${description || "No description provided."}"

Provide the response in raw JSON format matching this schema:
{
  "subtasks": [
    "subtask action description 1",
    "subtask action description 2"
  ],
  "smartNotes": "A short, helpful tip or context recommendation regarding how to execute this task efficiently."
}
Return only the valid JSON, no markdown blocks, no explaining text outside JSON.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const text = response.text?.trim() || "";
    let result;
    try {
      result = JSON.parse(text);
    } catch (e) {
      // Parsing fallback
      console.error("AI returned malformed JSON, applying regex extractor.", text);
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        result = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("Unable to parse AI response as JSON");
      }
    }

    res.json({
      suggestions: result.subtasks || [],
      smartNotes: result.smartNotes || "Focus on planning your steps clearly.",
      isMock: false,
    });
  } catch (err: any) {
    console.error("Gemini breakdown error:", err);
    // Graceful error fallback
    const mockRes = generateMockBreakdown(req.body.title, req.body.description);
    res.json({
      suggestions: mockRes,
      smartNotes: "Set specific blocks of uninterrupted focus time to make steady progress.",
      isMock: true,
      error: err.message,
    });
  }
});

// Endpoint 2: Priority recommendations and time estimations
app.post("/api/ai/recommend-priority", authenticateToken, async (req: any, res) => {
  try {
    const { title, description, dueDate } = req.body;
    if (!title) {
      return res.status(400).json({ error: "Task title is required" });
    }

    if (!ai) {
      // Mock Fallback
      const recommendedPriority = title.toLowerCase().match(/(asap|urgent|deadline|now|must)/)
        ? "urgent"
        : title.toLowerCase().match(/(important|core|critical|review)/)
        ? "high"
        : "medium";
      return res.json({
        priority: recommendedPriority,
        estimatedMinutes: 60,
        reason: "Estimated based on keyword analysis of task titles.",
        isMock: true,
      });
    }

    const prompt = `Analyze this task and recommend the optimal priority level (low, medium, high, urgent) and an estimated time in minutes to complete it.
    
Task: "${title}"
Description: "${description || "No description."}"
Due Date: "${dueDate || "No due date."}"

Format your output exactly in this JSON format:
{
  "priority": "low" | "medium" | "high" | "urgent",
  "estimatedMinutes": 45,
  "reason": "Clear explanation of why this priority and timeframe fits."
}
Return only the valid JSON.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const text = response.text?.trim() || "";
    let result;
    try {
      result = JSON.parse(text);
    } catch (e) {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        result = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("Malformed JSON response");
      }
    }

    res.json({
      priority: result.priority || "medium",
      estimatedMinutes: result.estimatedMinutes || 45,
      reason: result.reason || "Suggested based on optimal workflow planning.",
      isMock: false,
    });
  } catch (err: any) {
    console.error("Gemini recommendation error:", err);
    res.json({
      priority: "medium",
      estimatedMinutes: 45,
      reason: "Suggested standard estimate.",
      isMock: true,
    });
  }
});

// Helper for Mock AI suggestions
function generateMockBreakdown(title: string, description: string): string[] {
  const t = title.toLowerCase();
  if (t.includes("study") || t.includes("exam") || t.includes("learn")) {
    return ["Gather reference material and study guide", "Set up quiet study environment", "Revise core concepts and note key formulas", "Practice with mock problems", "Review difficult concepts"];
  }
  if (t.includes("work") || t.includes("project") || t.includes("report")) {
    return ["Define requirements and goals", "Draft initial structure/outline", "Compile data and write primary sections", "Add visual charts or metrics", "Proofread and polish deliverables"];
  }
  if (t.includes("shop") || t.includes("grocer") || t.includes("buy")) {
    return ["List essential items needed", "Organize items by store section", "Check pantry/closet for existing stock", "Compare options/prices online", "Execute purchasing and log expenses"];
  }
  if (t.includes("clean") || t.includes("home") || t.includes("house")) {
    return ["Declutter physical surfaces", "Wipe down counters and appliances", "Vacuum, sweep, or mop floors", "Organize closets or cabinets", "Empty trash bins and restock bags"];
  }
  return ["Outline clear milestones", "Dedicate a block of uninterrupted focus time", "Create draft or prototype", "Review work and apply corrections", "Complete final polish and check off task"];
}

// ----------------------
// SPA CLIENT INTEGRATION & PRODUCTION SETUP
// ----------------------

async function startServer() {
  // Vite Integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite middleware mounted (Development Mode).");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Production static files mounted.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`To-Do List Application Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
