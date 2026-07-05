/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Settings, Save, Globe, Eye, Volume2, ShieldAlert } from "lucide-react";
import { User, UserSettings, Priority } from "../types";

interface SettingsViewProps {
  token: string | null;
  user: User | null;
  onRefreshUser: () => void;
  onThemeToggle: (theme: "light" | "dark") => void;
}

export default function SettingsView({ token, user, onRefreshUser, onThemeToggle }: SettingsViewProps) {
  const currentSettings = user?.settings || {
    theme: "dark",
    language: "en",
    timeZone: "UTC",
    notificationPreferences: { email: true, browser: true, reminderTimeMinutes: 15 },
    defaultCategory: "Personal",
    defaultPriority: "medium" as Priority,
    dateFormat: "YYYY-MM-DD",
    timeFormat: "12h" as const,
  };

  const [theme, setTheme] = useState<"light" | "dark">(currentSettings.theme);
  const [language, setLanguage] = useState(currentSettings.language);
  const [timeZone, setTimeZone] = useState(currentSettings.timeZone);
  const [emailNotify, setEmailNotify] = useState(currentSettings.notificationPreferences?.email ?? true);
  const [browserNotify, setBrowserNotify] = useState(currentSettings.notificationPreferences?.browser ?? true);
  const [reminderMinutes, setReminderMinutes] = useState(currentSettings.notificationPreferences?.reminderTimeMinutes ?? 15);
  const [defaultCategory, setDefaultCategory] = useState(currentSettings.defaultCategory);
  const [defaultPriority, setDefaultPriority] = useState<Priority>(currentSettings.defaultPriority);
  const [dateFormat, setDateFormat] = useState(currentSettings.dateFormat);
  const [timeFormat, setTimeFormat] = useState<"12h" | "24h">(currentSettings.timeFormat);

  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState("");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError("");
    setSaveSuccess(false);

    const updatedSettings: UserSettings = {
      theme,
      language,
      timeZone,
      notificationPreferences: {
        email: emailNotify,
        browser: browserNotify,
        reminderTimeMinutes: Number(reminderMinutes),
      },
      defaultCategory,
      defaultPriority,
      dateFormat,
      timeFormat,
    };

    try {
      const res = await fetch("/api/user/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updatedSettings),
      });

      const data = await res.json();
      if (res.ok) {
        setSaveSuccess(true);
        onRefreshUser();
        onThemeToggle(theme);
        setTimeout(() => setSaveSuccess(false), 3000);
      } else {
        setSaveError(data.error || "Failed to update settings.");
      }
    } catch (err: any) {
      setSaveError(err.message || "An error occurred while saving.");
    }
  };

  return (
    <div id="settings-view-container" className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-extrabold tracking-tight text-gray-900 dark:text-white flex items-center gap-2">
          <Settings className="text-blue-500" size={20} />
          <span>User Preferences</span>
        </h2>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Configure layout options, language settings, notification defaults, and application themes.</p>
      </div>

      <form onSubmit={handleSave} className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-xs space-y-6">
        {/* Visual appearance options */}
        <div className="space-y-4">
          <h3 className="text-xs font-extrabold text-blue-500 uppercase tracking-wider flex items-center gap-1.5 border-b border-gray-50 dark:border-gray-850 pb-2">
            <Eye size={14} />
            <span>Appearance & Theme</span>
          </h3>

          <div className="grid grid-cols-2 gap-4">
            {/* Color Mode selector */}
            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-2">Color Theme</label>
              <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl gap-1">
                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  className={`flex-1 text-xs py-2 font-bold rounded-lg transition ${
                    theme === "light"
                      ? "bg-white text-gray-900 shadow-xs"
                      : "text-gray-500 hover:text-gray-800 dark:hover:text-gray-200"
                  }`}
                >
                  Light Mode
                </button>
                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  className={`flex-1 text-xs py-2 font-bold rounded-lg transition ${
                    theme === "dark"
                      ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-xs"
                      : "text-gray-500 hover:text-gray-800 dark:hover:text-gray-200"
                  }`}
                >
                  Dark Mode
                </button>
              </div>
            </div>

            {/* Time format selector */}
            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-2">Time Format</label>
              <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl gap-1">
                <button
                  type="button"
                  onClick={() => setTimeFormat("12h")}
                  className={`flex-1 text-xs py-2 font-bold rounded-lg transition ${
                    timeFormat === "12h"
                      ? "bg-white text-gray-900 shadow-xs"
                      : "text-gray-500 hover:text-gray-800 dark:hover:text-gray-200"
                  }`}
                >
                  12-Hour (AM/PM)
                </button>
                <button
                  type="button"
                  onClick={() => setTimeFormat("24h")}
                  className={`flex-1 text-xs py-2 font-bold rounded-lg transition ${
                    timeFormat === "24h"
                      ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-xs"
                      : "text-gray-500 hover:text-gray-800 dark:hover:text-gray-200"
                  }`}
                >
                  24-Hour Military
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Language & Localisation */}
        <div className="space-y-4">
          <h3 className="text-xs font-extrabold text-blue-500 uppercase tracking-wider flex items-center gap-1.5 border-b border-gray-50 dark:border-gray-850 pb-2">
            <Globe size={14} />
            <span>Localization & Region</span>
          </h3>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full text-xs font-semibold bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-2.5 text-gray-850 dark:text-white cursor-pointer focus:outline-none"
              >
                <option value="en">English (US)</option>
                <option value="es">Español</option>
                <option value="fr">Français</option>
                <option value="de">Deutsch</option>
                <option value="jp">日本語</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Timezone</label>
              <select
                value={timeZone}
                onChange={(e) => setTimeZone(e.target.value)}
                className="w-full text-xs font-semibold bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-2.5 text-gray-850 dark:text-white cursor-pointer focus:outline-none"
              >
                <option value="UTC">UTC (Greenwich Mean Time)</option>
                <option value="EST">EST (Eastern Standard Time)</option>
                <option value="PST">PST (Pacific Standard Time)</option>
                <option value="CET">CET (Central European Time)</option>
                <option value="JST">JST (Japan Standard Time)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Reminders Notifications alerts */}
        <div className="space-y-4">
          <h3 className="text-xs font-extrabold text-blue-500 uppercase tracking-wider flex items-center gap-1.5 border-b border-gray-50 dark:border-gray-850 pb-2">
            <Volume2 size={14} />
            <span>Reminder Alerts & Notifications</span>
          </h3>

          <div className="space-y-3">
            <label className="flex items-center gap-2 text-xs font-bold text-gray-600 dark:text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={emailNotify}
                onChange={(e) => setEmailNotify(e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Send Daily Email Schedule summary Digests</span>
            </label>

            <label className="flex items-center gap-2 text-xs font-bold text-gray-600 dark:text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={browserNotify}
                onChange={(e) => setBrowserNotify(e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Trigger browser desktop notifications alerts</span>
            </label>

            <div className="pt-2 max-w-xs">
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Alert threshold minutes before due-times</label>
              <select
                value={reminderMinutes}
                onChange={(e) => setReminderMinutes(Number(e.target.value))}
                className="w-full text-xs font-semibold bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-2.5 text-gray-850 dark:text-white cursor-pointer focus:outline-none"
              >
                <option value="5">5 minutes before</option>
                <option value="15">15 minutes before</option>
                <option value="30">30 minutes before</option>
                <option value="60">1 hour before</option>
              </select>
            </div>
          </div>
        </div>

        {/* Task defaults */}
        <div className="space-y-4">
          <h3 className="text-xs font-extrabold text-blue-500 uppercase tracking-wider flex items-center gap-1.5 border-b border-gray-50 dark:border-gray-850 pb-2">
            <Settings size={14} />
            <span>Task Defaults</span>
          </h3>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Default Priority Allocation</label>
              <select
                value={defaultPriority}
                onChange={(e) => setDefaultPriority(e.target.value as Priority)}
                className="w-full text-xs font-semibold bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-2.5 text-gray-850 dark:text-white cursor-pointer focus:outline-none"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Default Category</label>
              <select
                value={defaultCategory}
                onChange={(e) => setDefaultCategory(e.target.value)}
                className="w-full text-xs font-semibold bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-2.5 text-gray-850 dark:text-white cursor-pointer focus:outline-none"
              >
                <option value="Personal">Personal</option>
                <option value="Work">Work</option>
                <option value="Health">Health</option>
                <option value="Shopping">Shopping</option>
              </select>
            </div>
          </div>
        </div>

        {/* Save messages / Feedback indicators */}
        {saveSuccess && (
          <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-xl text-green-600 dark:text-green-400 text-xs font-bold text-center">
            ✔ Preferences and settings updated successfully!
          </div>
        )}
        {saveError && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-600 dark:text-red-400 text-xs font-bold text-center">
            ❌ {saveError}
          </div>
        )}

        {/* Submit */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            id="settings-save-btn"
            className="flex items-center gap-1.5 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
          >
            <Save size={14} />
            <span>Save Preferences</span>
          </button>
        </div>
      </form>
    </div>
  );
}
