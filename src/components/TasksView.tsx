/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import {
  Search,
  Filter,
  Plus,
  Trash2,
  CheckCircle,
  Archive,
  Pin,
  Paperclip,
  CheckSquare,
  Sparkles,
  Calendar,
  X,
  FileText,
  AlertCircle,
  Clock,
  HelpCircle,
  Star,
  Copy,
  ChevronDown
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Task, Category, Priority, TaskStatus, ChecklistItem, Attachment } from "../types";
import MarkdownNotes from "./MarkdownNotes";

interface TasksViewProps {
  token: string | null;
  tasks: Task[];
  categories: Category[];
  onRefreshTasks: () => void;
  onRefreshCategories: () => void;
  onXpAwarded: (xp: number, levelUp: boolean, newLevel: number, achievements: any[]) => void;
  selectedTaskExternal: Task | null;
  onClearSelectedTaskExternal: () => void;
}

export default function TasksView({
  token,
  tasks,
  categories,
  onRefreshTasks,
  onRefreshCategories,
  onXpAwarded,
  selectedTaskExternal,
  onClearSelectedTaskExternal,
}: TasksViewProps) {
  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterArchived, setFilterArchived] = useState(false);
  const [sortBy, setSortBy] = useState("default");

  // Selection state for bulk operations
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);

  // Modal / Form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Form Fields
  const [formTitle, setFormTitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formCategory, setFormCategory] = useState("Personal");
  const [formPriority, setFormPriority] = useState<Priority>("medium");
  const [formDueDate, setFormDueDate] = useState("");
  const [formDueTime, setFormDueTime] = useState("12:00");
  const [formStatus, setFormStatus] = useState<TaskStatus>("pending");
  const [formProgress, setFormProgress] = useState(0);
  const [formNotes, setFormNotes] = useState("");
  const [formEstimatedTime, setFormEstimatedTime] = useState(0);
  const [formActualTime, setFormActualTime] = useState(0);
  const [formIsPinned, setFormIsPinned] = useState(false);
  const [formIsImportant, setFormIsImportant] = useState(false);
  const [formChecklist, setFormChecklist] = useState<ChecklistItem[]>([]);
  const [formAttachments, setFormAttachments] = useState<Attachment[]>([]);
  const [formTagsString, setFormTagsString] = useState("");
  const [formRecurringFrequency, setFormRecurringFrequency] = useState<any>("none");

  // Custom Category quick add
  const [newCatName, setNewCatName] = useState("");
  const [newCatColor, setNewCatColor] = useState("#3B82F6");
  const [showCatAdder, setShowCatAdder] = useState(false);

  // Checklist input temp state
  const [tempCheckItem, setTempCheckItem] = useState("");

  // AI Suggestion state
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [aiSmartNotes, setAiSmartNotes] = useState("");
  const [aiError, setAiError] = useState("");

  // Handle external task selection (e.g. from Dashboard)
  useEffect(() => {
    if (selectedTaskExternal) {
      handleOpenEditModal(selectedTaskExternal);
      onClearSelectedTaskExternal();
    }
  }, [selectedTaskExternal]);

  // Clean form fields
  const resetForm = () => {
    setEditingTask(null);
    setFormTitle("");
    setFormDescription("");
    setFormCategory(categories[0]?.name || "Personal");
    setFormPriority("medium");
    setFormDueDate(new Date().toISOString().split("T")[0]);
    setFormDueTime("12:00");
    setFormStatus("pending");
    setFormProgress(0);
    setFormNotes("");
    setFormEstimatedTime(30);
    setFormActualTime(0);
    setFormIsPinned(false);
    setFormIsImportant(false);
    setFormChecklist([]);
    setFormAttachments([]);
    setFormTagsString("");
    setFormRecurringFrequency("none");

    setAiSuggestions([]);
    setAiSmartNotes("");
    setAiError("");
  };

  const handleOpenCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (task: Task) => {
    setEditingTask(task);
    setFormTitle(task.title);
    setFormDescription(task.description || "");
    setFormCategory(task.category);
    setFormPriority(task.priority);
    setFormDueDate(task.dueDate);
    setFormDueTime(task.dueTime || "12:00");
    setFormStatus(task.status);
    setFormProgress(task.progress || 0);
    setFormNotes(task.notes || "");
    setFormEstimatedTime(task.estimatedTime || 0);
    setFormActualTime(task.actualTime || 0);
    setFormIsPinned(!!task.isPinned);
    setFormIsImportant(!!task.isImportant);
    setFormChecklist(task.checklist || []);
    setFormAttachments(task.attachments || []);
    setFormTagsString(task.tags ? task.tags.join(", ") : "");
    setFormRecurringFrequency(task.recurring?.frequency || "none");

    setAiSuggestions([]);
    setAiSmartNotes("");
    setAiError("");
    setIsModalOpen(true);
  };

  // Add Custom Category Quick Creation
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newCatName.trim(),
          color: newCatColor,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        onRefreshCategories();
        setFormCategory(data.name);
        setNewCatName("");
        setShowCatAdder(false);
      } else {
        alert(data.error || "Failed to create category");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Task Submission
  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    const tags = formTagsString
      ? formTagsString
          .split(",")
          .map((t) => t.trim())
          .filter((t) => t.length > 0)
      : [];

    const payload = {
      title: formTitle.trim(),
      description: formDescription.trim(),
      category: formCategory,
      priority: formPriority,
      dueDate: formDueDate,
      dueTime: formDueTime,
      status: formStatus,
      progress: formStatus === "completed" ? 100 : formProgress,
      notes: formNotes,
      estimatedTime: formEstimatedTime,
      actualTime: formActualTime,
      isPinned: formIsPinned,
      isImportant: formIsImportant,
      checklist: formChecklist,
      attachments: formAttachments,
      tags,
      recurring: { frequency: formRecurringFrequency },
    };

    try {
      const url = editingTask ? `/api/tasks/${editingTask.id}` : "/api/tasks";
      const method = editingTask ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok) {
        setIsModalOpen(false);
        onRefreshTasks();
        if (data.xpAwarded && data.xpAwarded > 0) {
          onXpAwarded(data.xpAwarded, data.levelUp, data.newLevel, data.unlockedAchievements || []);
        }
      } else {
        alert(data.error || "Failed to save task");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete Task
  const handleDeleteTask = async (id: string) => {
    if (!confirm("Are you sure you want to delete this task permanently?")) return;

    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        onRefreshTasks();
        setIsModalOpen(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Patch individual task status/checkbox directly
  const handleToggleTaskStatus = async (task: Task) => {
    const nextStatus: TaskStatus = task.status === "completed" ? "pending" : "completed";
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: nextStatus,
          progress: nextStatus === "completed" ? 100 : 0,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        onRefreshTasks();
        if (data.xpAwarded && data.xpAwarded > 0) {
          onXpAwarded(data.xpAwarded, data.levelUp, data.newLevel, data.unlockedAchievements || []);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Toggle Pinned status directly
  const handleTogglePin = async (task: Task, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          isPinned: !task.isPinned,
        }),
      });
      if (res.ok) {
        onRefreshTasks();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Duplicate Task
  const handleDuplicateTask = async (task: Task) => {
    const duplicatedPayload = {
      ...task,
      title: `${task.title} (Copy)`,
      id: undefined,
      createdDate: undefined,
      updatedDate: undefined,
    };

    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(duplicatedPayload),
      });
      if (res.ok) {
        onRefreshTasks();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // File Attachment Upload (Reads as base64 and adds dynamically)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      alert("Maximum file attachment size is 8MB.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const newAttachment: Attachment = {
        id: `att-${crypto.randomUUID()}`,
        name: file.name,
        type: file.type,
        size: file.size,
        data: reader.result as string, // Base64 Data URL
      };
      setFormAttachments((prev) => [...prev, newAttachment]);
    };
    reader.readAsDataURL(file);
  };

  const removeAttachment = (id: string) => {
    setFormAttachments((prev) => prev.filter((att) => att.id !== id));
  };

  // Checklist Helpers
  const addChecklistItem = () => {
    if (!tempCheckItem.trim()) return;
    const newItem: ChecklistItem = {
      id: `check-${crypto.randomUUID()}`,
      text: tempCheckItem.trim(),
      completed: false,
    };
    setFormChecklist((prev) => [...prev, newItem]);
    setTempCheckItem("");
  };

  const toggleChecklistItem = (id: string) => {
    setFormChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item))
    );
  };

  const removeChecklistItem = (id: string) => {
    setFormChecklist((prev) => prev.filter((item) => item.id !== id));
  };

  // BULK ACTIONS
  const handleBulkAction = async (action: "complete" | "delete" | "archive") => {
    if (selectedTaskIds.length === 0) return;

    if (action === "delete" && !confirm(`Are you sure you want to delete ${selectedTaskIds.length} tasks?`)) return;

    try {
      const res = await fetch("/api/tasks/bulk", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ids: selectedTaskIds,
          action,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        onRefreshTasks();
        setSelectedTaskIds([]);
        if (data.xpAwarded && data.xpAwarded > 0) {
          onXpAwarded(data.xpAwarded, data.levelUp, data.newLevel, data.unlockedAchievements || []);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const toggleSelectTask = (id: string) => {
    setSelectedTaskIds((prev) =>
      prev.includes(id) ? prev.filter((tId) => tId !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = (filteredTasksList: Task[]) => {
    if (selectedTaskIds.length === filteredTasksList.length) {
      setSelectedTaskIds([]);
    } else {
      setSelectedTaskIds(filteredTasksList.map((t) => t.id));
    }
  };

  // ------------------------------------
  // GEMINI AI INTEGRATIONS
  // ------------------------------------

  // AI Checklist breakdown
  const handleGetAiSuggestions = async () => {
    if (!formTitle.trim()) {
      alert("Please enter a task title first so Gemini can analyze it.");
      return;
    }

    setIsAiLoading(true);
    setAiError("");
    setAiSuggestions([]);

    try {
      const res = await fetch("/api/ai/suggest", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: formTitle,
          description: formDescription,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setAiSuggestions(data.suggestions || []);
        setAiSmartNotes(data.smartNotes || "");
      } else {
        setAiError(data.error || "Failed to generate suggestions.");
      }
    } catch (err: any) {
      setAiError(err.message || "An error occurred.");
    } finally {
      setIsAiLoading(false);
    }
  };

  // AI Smart Priority & Time Recommendation
  const handleGetAiRecommendations = async () => {
    if (!formTitle.trim()) {
      alert("Please enter a task title first.");
      return;
    }

    setIsAiLoading(true);
    setAiError("");

    try {
      const res = await fetch("/api/ai/recommend-priority", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: formTitle,
          description: formDescription,
          dueDate: formDueDate,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.priority) setFormPriority(data.priority);
        if (data.estimatedMinutes) setFormEstimatedTime(data.estimatedMinutes);
        if (data.reason) {
          setAiSmartNotes(data.reason);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsAiLoading(false);
    }
  };

  const addAiSuggestionToChecklist = (text: string) => {
    const newItem: ChecklistItem = {
      id: `check-${crypto.randomUUID()}`,
      text,
      completed: false,
    };
    setFormChecklist((prev) => [...prev, newItem]);
    setAiSuggestions((prev) => prev.filter((s) => s !== text));
  };

  const addAllAiSuggestions = () => {
    const newItems = aiSuggestions.map((text) => ({
      id: `check-${crypto.randomUUID()}`,
      text,
      completed: false,
    }));
    setFormChecklist((prev) => [...prev, ...newItems]);
    setAiSuggestions([]);
  };

  // Apply Frontend Filter Logic
  const getFilteredTasks = () => {
    let list = [...tasks];

    // Status filter (Custom tab selectors)
    if (filterStatus !== "all") {
      list = list.filter((t) => t.status === filterStatus);
    }

    // Category filter
    if (filterCategory) {
      list = list.filter((t) => t.category.toLowerCase() === filterCategory.toLowerCase());
    }

    // Priority filter
    if (filterPriority) {
      list = list.filter((t) => t.priority.toLowerCase() === filterPriority.toLowerCase());
    }

    // Archived state
    list = list.filter((t) => !!t.isArchived === filterArchived);

    // Search term
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    }

    // Sorting
    if (sortBy === "dueDate_asc") {
      list.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
    } else if (sortBy === "dueDate_desc") {
      list.sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime());
    } else if (sortBy === "created_desc") {
      list.sort((a, b) => new Date(b.createdDate).getTime() - new Date(a.createdDate).getTime());
    } else if (sortBy === "priority_desc") {
      const pMap: any = { low: 0, medium: 1, high: 2, urgent: 3 };
      list.sort((a, b) => pMap[b.priority] - pMap[a.priority]);
    } else if (sortBy === "title_asc") {
      list.sort((a, b) => a.title.localeCompare(b.title));
    } else {
      // Default pinned first, then created desc
      list.sort((a, b) => {
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;
        return new Date(b.createdDate).getTime() - new Date(a.createdDate).getTime();
      });
    }

    return list;
  };

  const filteredTasks = getFilteredTasks();
  const pinnedTasks = filteredTasks.filter((t) => t.isPinned);
  const unpinnedTasks = filteredTasks.filter((t) => !t.isPinned);

  return (
    <div id="tasks-view-container" className="space-y-6">
      {/* Title & Add Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-gray-900 dark:text-white flex items-center gap-2">
            <span>My Task Board</span>
            <span className="text-xs bg-gray-100 dark:bg-gray-800 text-gray-500 font-semibold px-2 py-0.5 rounded-full">
              {filteredTasks.length} tasks
            </span>
          </h2>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Organize, estimate, and use AI features to scale your daily focus.</p>
        </div>
        <button
          id="btn-create-task"
          onClick={handleOpenCreateModal}
          className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition cursor-pointer shadow-sm"
        >
          <Plus size={14} />
          <span>New Task</span>
        </button>
      </div>

      {/* Control Panel: Search & Select Filter Bar */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          {/* Search Box */}
          <div className="flex-1 relative flex items-center">
            <Search className="absolute left-3.5 text-gray-400" size={16} />
            <input
              id="task-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title, description, or custom tags..."
              className="w-full bg-gray-50 dark:bg-gray-800 text-xs font-medium border-none rounded-xl pl-10 pr-4 py-2.5 text-gray-800 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {/* Category Select */}
            <select
              id="filter-category-select"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="bg-gray-50 dark:bg-gray-800 text-xs font-semibold text-gray-600 dark:text-gray-300 border-none rounded-xl py-2.5 px-3 cursor-pointer focus:outline-none"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>

            {/* Priority Select */}
            <select
              id="filter-priority-select"
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="bg-gray-50 dark:bg-gray-800 text-xs font-semibold text-gray-600 dark:text-gray-300 border-none rounded-xl py-2.5 px-3 cursor-pointer focus:outline-none"
            >
              <option value="">All Priorities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>

            {/* Sort Select */}
            <select
              id="filter-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-gray-50 dark:bg-gray-800 text-xs font-semibold text-gray-600 dark:text-gray-300 border-none rounded-xl py-2.5 px-3 cursor-pointer focus:outline-none"
            >
              <option value="default">Default Sort</option>
              <option value="dueDate_asc">Due Date (Asc)</option>
              <option value="dueDate_desc">Due Date (Desc)</option>
              <option value="created_desc">Created Date</option>
              <option value="priority_desc">Priority (High-Low)</option>
              <option value="title_asc">Title A-Z</option>
            </select>

            {/* Show Archived Toggle Button */}
            <button
              id="btn-toggle-archived"
              onClick={() => setFilterArchived(!filterArchived)}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 border border-gray-100 dark:border-gray-800 rounded-xl text-xs font-semibold transition ${
                filterArchived
                  ? "bg-amber-50 dark:bg-amber-950/20 text-amber-600 border-amber-200"
                  : "text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800"
              }`}
            >
              <Archive size={14} />
              <span>{filterArchived ? "Archived Logs" : "Active Tasks"}</span>
            </button>
          </div>
        </div>

        {/* Custom Tab selectors for status */}
        <div className="flex bg-gray-50 dark:bg-gray-850 p-1 rounded-xl w-fit flex-wrap gap-1">
          {[
            { id: "all", label: "All" },
            { id: "pending", label: "Pending" },
            { id: "in_progress", label: "In Progress" },
            { id: "completed", label: "Completed" },
          ].map((tab) => (
            <button
              key={tab.id}
              id={`tab-status-${tab.id}`}
              onClick={() => setFilterStatus(tab.id)}
              className={`text-xs px-3 py-1.5 font-bold rounded-lg transition ${
                filterStatus === tab.id
                  ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-xs"
                  : "text-gray-500 hover:text-gray-800 dark:hover:text-gray-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bulk Action Panel (Active when tasks are selected) */}
      <AnimatePresence>
        {selectedTaskIds.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 15 }}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-blue-500/10 border border-blue-500/20 p-4 rounded-2xl"
          >
            <div className="flex items-center gap-2">
              <CheckSquare size={16} className="text-blue-500 animate-pulse" />
              <span className="text-xs font-bold text-blue-700 dark:text-blue-400">
                {selectedTaskIds.length} tasks selected
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                id="bulk-btn-complete"
                onClick={() => handleBulkAction("complete")}
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-semibold transition"
              >
                <CheckCircle size={12} />
                <span>Bulk Complete</span>
              </button>
              <button
                id="bulk-btn-archive"
                onClick={() => handleBulkAction("archive")}
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-gray-600 hover:bg-gray-700 text-white rounded-lg text-xs font-semibold transition"
              >
                <Archive size={12} />
                <span>Bulk Archive</span>
              </button>
              <button
                id="bulk-btn-delete"
                onClick={() => handleBulkAction("delete")}
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold transition"
              >
                <Trash2 size={12} />
                <span>Bulk Delete</span>
              </button>
              <button
                id="bulk-btn-cancel"
                onClick={() => setSelectedTaskIds([])}
                className="text-xs text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 px-2 py-1.5"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Grid List View of Cards */}
      <div id="tasks-list-grid" className="space-y-6">
        {filteredTasks.length === 0 ? (
          <div className="py-12 text-center bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-xs">
            <CheckCircle className="mx-auto text-gray-300 dark:text-gray-700 mb-3" size={32} />
            <p className="text-sm font-bold text-gray-700 dark:text-gray-300">No tasks found matching filters</p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Try relaxing filters, search parameters or click New Task to create one.</p>
          </div>
        ) : (
          <>
            {/* PINNED SECTION */}
            {pinnedTasks.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-[10px] uppercase tracking-wider font-extrabold text-blue-500 flex items-center gap-1 pl-1">
                  <Pin size={10} className="fill-blue-500 rotate-45" />
                  <span>Pinned Tasks</span>
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {pinnedTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      categories={categories}
                      isSelected={selectedTaskIds.includes(task.id)}
                      onSelectToggle={toggleSelectTask}
                      onToggleStatus={handleToggleTaskStatus}
                      onTogglePin={(e) => handleTogglePin(task, e)}
                      onDuplicate={() => handleDuplicateTask(task)}
                      onEdit={() => handleOpenEditModal(task)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* UNPINNED SECTION */}
            {unpinnedTasks.length > 0 && (
              <div className="space-y-3">
                {pinnedTasks.length > 0 && (
                  <h4 className="text-[10px] uppercase tracking-wider font-extrabold text-gray-400 dark:text-gray-500 pl-1">
                    <span>Other Tasks</span>
                  </h4>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {unpinnedTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      categories={categories}
                      isSelected={selectedTaskIds.includes(task.id)}
                      onSelectToggle={toggleSelectTask}
                      onToggleStatus={handleToggleTaskStatus}
                      onTogglePin={(e) => handleTogglePin(task, e)}
                      onDuplicate={() => handleDuplicateTask(task)}
                      onEdit={() => handleOpenEditModal(task)}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* CREATE / EDIT TASK DRAWER MODAL */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex justify-end z-50">
            {/* Modal Backdrop click */}
            <div className="absolute inset-0" onClick={() => setIsModalOpen(false)} />

            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="relative w-full max-w-2xl bg-white dark:bg-gray-900 h-full overflow-y-auto shadow-2xl flex flex-col z-10"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800">
                <h3 className="font-extrabold text-gray-900 dark:text-white text-base">
                  {editingTask ? "Edit Task" : "Create New Task"}
                </h3>
                <div className="flex items-center gap-2">
                  {editingTask && (
                    <button
                      type="button"
                      id="form-delete-btn"
                      onClick={() => handleDeleteTask(editingTask.id)}
                      className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition"
                      title="Delete Task"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Form Body */}
              <form onSubmit={handleSaveTask} className="flex-1 p-6 space-y-5">
                {/* AI Features Recommendation bar */}
                <div className="flex bg-gradient-to-r from-amber-500/10 to-transparent p-3.5 rounded-xl border border-amber-500/10 items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <Sparkles size={16} className="text-amber-500 animate-pulse flex-shrink-0" />
                    <div>
                      <p className="text-[11px] font-bold text-gray-800 dark:text-gray-200">Gemini Task Optimization</p>
                      <p className="text-[9px] text-gray-400 dark:text-gray-500 truncate">Auto-breakdown checklists & suggest priorities</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      id="btn-ai-recommend"
                      onClick={handleGetAiRecommendations}
                      disabled={isAiLoading}
                      className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-600 disabled:bg-gray-200 dark:disabled:bg-gray-800 text-white rounded-lg text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      <span>Priority Recommendation</span>
                    </button>
                    <button
                      type="button"
                      id="btn-ai-breakdown"
                      onClick={handleGetAiSuggestions}
                      disabled={isAiLoading}
                      className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200 dark:disabled:bg-gray-800 text-white rounded-lg text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      <span>Sub-Tasks Breakdown</span>
                    </button>
                  </div>
                </div>

                {isAiLoading && (
                  <div className="flex items-center justify-center p-3 text-xs text-amber-600 font-semibold gap-2 animate-pulse bg-amber-50 dark:bg-amber-950/20 rounded-xl">
                    <Clock size={14} className="animate-spin" />
                    <span>Gemini is generating smart insights, please wait...</span>
                  </div>
                )}

                {/* AI Suggestions Display */}
                {aiSuggestions.length > 0 && (
                  <div className="bg-blue-500/5 border border-blue-500/10 p-4 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-blue-500 flex items-center gap-1">
                        <CheckSquare size={12} />
                        <span>Suggested Sub-Tasks ({aiSuggestions.length})</span>
                      </p>
                      <button
                        type="button"
                        onClick={addAllAiSuggestions}
                        className="text-[10px] text-blue-600 dark:text-blue-400 font-bold hover:underline"
                      >
                        Add All
                      </button>
                    </div>
                    <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                      {aiSuggestions.map((s, i) => (
                        <div key={i} className="flex justify-between items-center p-2 rounded-lg bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-850">
                          <span className="text-xs text-gray-700 dark:text-gray-300">{s}</span>
                          <button
                            type="button"
                            onClick={() => addAiSuggestionToChecklist(s)}
                            className="text-[10px] bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-bold px-2 py-0.5 rounded"
                          >
                            Add
                          </button>
                        </div>
                      ))}
                    </div>
                    {aiSmartNotes && (
                      <p className="text-[9px] text-gray-400 dark:text-gray-500 italic mt-2">
                        💡 Tip: {aiSmartNotes}
                      </p>
                    )}
                  </div>
                )}

                {/* Title Input */}
                <div>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Task Title *</label>
                  <input
                    id="form-title"
                    type="text"
                    required
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="E.g. Design app homepage prototype"
                    className="w-full text-xs font-semibold bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-2.5 text-gray-800 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                {/* Description Input */}
                <div>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Description</label>
                  <textarea
                    id="form-description"
                    rows={2}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Short summary of task context..."
                    className="w-full text-xs bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-2.5 text-gray-800 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                {/* Grid Double Columns */}
                <div className="grid grid-cols-2 gap-4">
                  {/* Category Selection with Quick Adder */}
                  <div className="relative">
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1 flex justify-between">
                      <span>Category</span>
                      <button
                        type="button"
                        onClick={() => setShowCatAdder(!showCatAdder)}
                        className="text-[10px] text-blue-600 dark:text-blue-400 font-bold"
                      >
                        {showCatAdder ? "Cancel" : "+ Add Custom"}
                      </button>
                    </label>

                    {showCatAdder ? (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-850 border border-gray-100 dark:border-gray-800 p-3 rounded-xl shadow-lg z-20 space-y-2">
                        <input
                          type="text"
                          value={newCatName}
                          onChange={(e) => setNewCatName(e.target.value)}
                          placeholder="Category name..."
                          className="w-full text-[10px] bg-gray-50 dark:bg-gray-800 border-none rounded px-2.5 py-1.5 focus:outline-none text-gray-850 dark:text-white"
                        />
                        <div className="flex gap-1">
                          {["#3B82F6", "#EF4444", "#10B981", "#F59E0B", "#EC4899", "#8B5CF6"].map((color) => (
                            <button
                              type="button"
                              key={color}
                              onClick={() => setNewCatColor(color)}
                              className={`w-4 h-4 rounded-full border ${
                                newCatColor === color ? "border-gray-800 scale-110" : "border-transparent"
                              }`}
                              style={{ backgroundColor: color }}
                            />
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={handleCreateCategory}
                          className="w-full text-[9px] bg-blue-600 text-white font-bold py-1.5 rounded"
                        >
                          Save Category
                        </button>
                      </div>
                    ) : null}

                    <select
                      id="form-category"
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full text-xs font-semibold bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-2.5 text-gray-800 dark:text-white cursor-pointer focus:outline-none"
                    >
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.name}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Priority Level */}
                  <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Priority Level</label>
                    <select
                      id="form-priority"
                      value={formPriority}
                      onChange={(e) => setFormPriority(e.target.value as Priority)}
                      className="w-full text-xs font-semibold bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-2.5 text-gray-800 dark:text-white cursor-pointer focus:outline-none"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>

                  {/* Due Date */}
                  <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Due Date</label>
                    <input
                      id="form-duedate"
                      type="date"
                      value={formDueDate}
                      onChange={(e) => setFormDueDate(e.target.value)}
                      className="w-full text-xs font-semibold bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-2.5 text-gray-800 dark:text-white focus:outline-none"
                    />
                  </div>

                  {/* Due Time */}
                  <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Due Time</label>
                    <input
                      id="form-duetime"
                      type="time"
                      value={formDueTime}
                      onChange={(e) => setFormDueTime(e.target.value)}
                      className="w-full text-xs font-semibold bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-2.5 text-gray-800 dark:text-white focus:outline-none"
                    />
                  </div>

                  {/* Task Status */}
                  <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Status</label>
                    <select
                      id="form-status"
                      value={formStatus}
                      onChange={(e) => setFormStatus(e.target.value as TaskStatus)}
                      className="w-full text-xs font-semibold bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-2.5 text-gray-800 dark:text-white cursor-pointer focus:outline-none"
                    >
                      <option value="pending">Pending</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>

                  {/* Progress Slider */}
                  <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">
                      Progress ({formProgress}%)
                    </label>
                    <input
                      id="form-progress"
                      type="range"
                      min="0"
                      max="100"
                      value={formProgress}
                      onChange={(e) => setFormProgress(Number(e.target.value))}
                      className="w-full accent-blue-600 mt-2 cursor-pointer"
                    />
                  </div>

                  {/* Estimated Minutes */}
                  <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1 flex items-center gap-1">
                      <Clock size={12} />
                      <span>Est. Focus Time (min)</span>
                    </label>
                    <input
                      id="form-est-time"
                      type="number"
                      min="0"
                      value={formEstimatedTime}
                      onChange={(e) => setFormEstimatedTime(Number(e.target.value))}
                      className="w-full text-xs font-semibold bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-2.5 text-gray-800 dark:text-white focus:outline-none"
                    />
                  </div>

                  {/* Actual Minutes */}
                  <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1 flex items-center gap-1">
                      <Clock size={12} />
                      <span>Actual Time Spent (min)</span>
                    </label>
                    <input
                      id="form-act-time"
                      type="number"
                      min="0"
                      value={formActualTime}
                      onChange={(e) => setFormActualTime(Number(e.target.value))}
                      className="w-full text-xs font-semibold bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-2.5 text-gray-800 dark:text-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* Tags input */}
                <div>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Tags (comma separated)</label>
                  <input
                    id="form-tags"
                    type="text"
                    value={formTagsString}
                    onChange={(e) => setFormTagsString(e.target.value)}
                    placeholder="E.g. urgent, website, design, q3"
                    className="w-full text-xs font-semibold bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-2.5 text-gray-800 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                {/* Recurring frequency selection */}
                <div>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Recurring Pattern</label>
                  <select
                    id="form-recurring"
                    value={formRecurringFrequency}
                    onChange={(e) => setFormRecurringFrequency(e.target.value)}
                    className="w-full text-xs font-semibold bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-2.5 text-gray-800 dark:text-white cursor-pointer focus:outline-none"
                  >
                    <option value="none">No Repeat</option>
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>

                {/* Pinned & Important Checkboxes */}
                <div className="flex items-center gap-6">
                  <label className="flex items-center gap-2 text-xs font-bold text-gray-600 dark:text-gray-300 cursor-pointer">
                    <input
                      id="form-pinned-check"
                      type="checkbox"
                      checked={formIsPinned}
                      onChange={(e) => setFormIsPinned(e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>Pin to Top of Board</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-bold text-gray-600 dark:text-gray-300 cursor-pointer">
                    <input
                      id="form-important-check"
                      type="checkbox"
                      checked={formIsImportant}
                      onChange={(e) => setFormIsImportant(e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="flex items-center gap-1">
                      <Star size={12} className="fill-amber-500 text-amber-500" />
                      <span>Mark Important</span>
                    </span>
                  </label>
                </div>

                {/* Task Checklist items sub-manager */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400">Action Checklist</label>
                  <div className="flex gap-2">
                    <input
                      id="form-checklist-temp-input"
                      type="text"
                      value={tempCheckItem}
                      onChange={(e) => setTempCheckItem(e.target.value)}
                      placeholder="Add sub-task item details..."
                      className="flex-1 text-xs font-semibold bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:text-white"
                      onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addChecklistItem())}
                    />
                    <button
                      type="button"
                      id="form-checklist-add-btn"
                      onClick={addChecklistItem}
                      className="px-4 py-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-750 rounded-xl text-xs font-bold text-gray-700 dark:text-gray-300 transition"
                    >
                      Add
                    </button>
                  </div>

                  <div className="space-y-1.5 max-h-44 overflow-y-auto">
                    {formChecklist.map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-2 rounded-xl bg-gray-50 dark:bg-gray-850 border border-gray-100/50 dark:border-gray-800/50">
                        <label className="flex items-center gap-2 min-w-0 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={item.completed}
                            onChange={() => toggleChecklistItem(item.id)}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className={`text-xs ${item.completed ? "line-through text-gray-400 dark:text-gray-500" : "text-gray-700 dark:text-gray-300"} truncate`}>
                            {item.text}
                          </span>
                        </label>
                        <button
                          type="button"
                          onClick={() => removeChecklistItem(item.id)}
                          className="text-gray-400 hover:text-red-500 p-1"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* File Attachments upload section */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400">Attachments</label>
                  <div className="flex items-center justify-center border-2 border-dashed border-gray-100 dark:border-gray-800 hover:border-blue-500/30 rounded-xl p-4 transition relative bg-gray-50/20 dark:bg-gray-950/20">
                    <input
                      type="file"
                      onChange={handleFileUpload}
                      className="absolute inset-0 opacity-0 cursor-pointer z-10"
                    />
                    <div className="text-center">
                      <Paperclip className="mx-auto text-gray-400 mb-1" size={16} />
                      <p className="text-[10px] text-gray-500 dark:text-gray-400 font-semibold">Click or drag & drop documents/images here</p>
                      <p className="text-[9px] text-gray-400 dark:text-gray-500 mt-0.5">PDF, ZIP, PNG, JPG (Max 8MB)</p>
                    </div>
                  </div>

                  {/* Attachments preview list */}
                  <div className="grid grid-cols-2 gap-2">
                    {formAttachments.map((att) => (
                      <div key={att.id} className="p-2 rounded-xl bg-gray-50 dark:bg-gray-850 border border-gray-100 dark:border-gray-800 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {att.type.startsWith("image/") ? (
                            <img src={att.data} alt={att.name} className="w-8 h-8 rounded object-cover flex-shrink-0" referrerPolicy="no-referrer" />
                          ) : (
                            <div className="w-8 h-8 rounded bg-blue-100 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center flex-shrink-0">
                              <FileText size={14} />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold text-gray-700 dark:text-gray-300 truncate">{att.name}</p>
                            <p className="text-[8px] text-gray-400 dark:text-gray-500">{(att.size / 1024).toFixed(0)} KB</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeAttachment(att.id)}
                          className="text-gray-400 hover:text-red-500 p-1"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Markdown Notes Component integration */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400">Rich Markdown Notes</label>
                  <MarkdownNotes value={formNotes} onChange={setFormNotes} />
                </div>

                {/* Actions bottom */}
                <div className="flex gap-3 justify-end pt-4 border-t border-gray-100 dark:border-gray-800">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-gray-100 dark:border-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-850 text-xs font-bold transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    id="form-submit-btn"
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Subcomponent: TaskCard
interface TaskCardProps {
  key?: string;
  task: Task;
  categories: Category[];
  isSelected: boolean;
  onSelectToggle: (id: string) => void;
  onToggleStatus: (task: Task) => void;
  onTogglePin: (e: React.MouseEvent) => void;
  onDuplicate: () => void;
  onEdit: () => void;
}

function TaskCard({
  task,
  categories,
  isSelected,
  onSelectToggle,
  onToggleStatus,
  onTogglePin,
  onDuplicate,
  onEdit,
}: TaskCardProps) {
  const catObj = categories.find((c) => c.name.toLowerCase() === task.category.toLowerCase());
  const categoryColor = catObj ? catObj.color : "#3B82F6";

  const isCompleted = task.status === "completed";

  const checklistTotal = task.checklist ? task.checklist.length : 0;
  const checklistDone = task.checklist ? task.checklist.filter((item) => item.completed).length : 0;

  return (
    <div
      onClick={onEdit}
      className={`group bg-white dark:bg-gray-900 border ${
        isSelected
          ? "border-blue-500 dark:border-blue-700 shadow-md ring-1 ring-blue-500"
          : "border-gray-100 dark:border-gray-800 hover:border-blue-200 dark:hover:border-blue-900 shadow-xs"
      } rounded-2xl p-4 cursor-pointer hover:-translate-y-0.5 transition flex flex-col justify-between gap-3 h-full relative`}
    >
      {/* Pinned Marker Indicator on Card Hover */}
      <button
        id={`btn-pin-${task.id}`}
        onClick={onTogglePin}
        className={`absolute top-3 right-3 p-1 rounded-md opacity-0 group-hover:opacity-100 transition hover:bg-gray-50 dark:hover:bg-gray-800 ${
          task.isPinned ? "opacity-100 text-blue-500" : "text-gray-400"
        }`}
        title={task.isPinned ? "Unpin task" : "Pin task"}
      >
        <Pin size={13} className={`rotate-45 ${task.isPinned ? "fill-blue-500" : ""}`} />
      </button>

      <div>
        {/* Header Block on Card */}
        <div className="flex items-center gap-2 pr-6">
          <input
            id={`chk-task-select-${task.id}`}
            type="checkbox"
            checked={isSelected}
            onChange={() => onSelectToggle(task.id)}
            onClick={(e) => e.stopPropagation()}
            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 h-3.5 w-3.5"
            title="Select task"
          />
          <span
            className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md text-white"
            style={{ backgroundColor: categoryColor }}
          >
            {task.category}
          </span>

          <span
            className={`text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded-md ${
              task.priority === "urgent"
                ? "bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-900/10"
                : task.priority === "high"
                ? "bg-orange-50 dark:bg-orange-950/20 text-orange-600 border border-orange-100"
                : task.priority === "medium"
                ? "bg-blue-50 dark:bg-blue-950/20 text-blue-600 border border-blue-100"
                : "bg-gray-50 dark:bg-gray-800 text-gray-500"
            }`}
          >
            {task.priority}
          </span>
        </div>

        {/* Title */}
        <h3
          onClick={(e) => {
            e.stopPropagation();
            onToggleStatus(task);
          }}
          className={`text-sm font-bold mt-2.5 flex items-start gap-2 ${
            isCompleted
              ? "line-through text-gray-400 dark:text-gray-500 font-semibold"
              : "text-gray-800 dark:text-gray-100 group-hover:text-blue-600 dark:group-hover:text-blue-400"
          }`}
        >
          <div className="mt-0.5">
            {isCompleted ? (
              <CheckCircle size={14} className="text-green-500 fill-green-500/10 flex-shrink-0" />
            ) : (
              <div className="w-3.5 h-3.5 border-2 border-gray-300 dark:border-gray-600 rounded-full hover:border-green-500 transition flex-shrink-0" />
            )}
          </div>
          <span className="leading-snug">{task.title}</span>
        </h3>

        {/* Short Description */}
        {task.description && (
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 line-clamp-2 leading-relaxed">
            {task.description}
          </p>
        )}
      </div>

      {/* Checklist, Attachments & Time indicators */}
      <div className="border-t border-gray-50 dark:border-gray-850 pt-2.5 mt-1 space-y-2">
        {/* Progress Bar or Checklist metrics */}
        {checklistTotal > 0 && (
          <div className="flex items-center justify-between text-[10px] text-gray-500 dark:text-gray-400 font-medium">
            <span className="flex items-center gap-1">
              <CheckSquare size={10} />
              <span>Checklist: {checklistDone}/{checklistTotal}</span>
            </span>
            <span>{Math.round((checklistDone / checklistTotal) * 100)}%</span>
          </div>
        )}

        <div className="flex items-center justify-between text-[10px] text-gray-400 dark:text-gray-500">
          {/* Due date badge */}
          <div className="flex items-center gap-1 font-semibold">
            <Calendar size={11} />
            <span className={task.dueDate < new Date().toISOString().split("T")[0] && !isCompleted ? "text-red-500" : ""}>
              {task.dueDate}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Attachment icon */}
            {task.attachments && task.attachments.length > 0 && (
              <span className="flex items-center gap-0.5 font-bold text-gray-400" title="Has attachments">
                <Paperclip size={10} />
                <span>{task.attachments.length}</span>
              </span>
            )}

            {/* Duration estimations */}
            {task.estimatedTime > 0 && (
              <span className="flex items-center gap-0.5 font-bold text-gray-400" title="Estimated focused time">
                <Clock size={10} />
                <span>{task.estimatedTime}m</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
