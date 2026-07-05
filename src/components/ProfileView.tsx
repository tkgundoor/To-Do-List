/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { User as UserIcon, Award, Flame, UserCircle2, KeyRound, ShieldAlert, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import { User as UserType } from "../types";

interface ProfileViewProps {
  token: string | null;
  user: UserType | null;
  onRefreshUser: () => void;
  onLogout: () => void;
}

export default function ProfileView({ token, user, onRefreshUser, onLogout }: ProfileViewProps) {
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [avatarData, setAvatarData] = useState(user?.avatarUrl || "");

  // Password fields
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [updateSuccess, setUpdateSuccess] = useState(false);
  const [updateError, setUpdateError] = useState("");

  const [pwdSuccess, setPwdSuccess] = useState(false);
  const [pwdError, setPwdError] = useState("");

  // Base64 file reader for avatar
  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert("Maximum avatar image size is 2MB.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatarData(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Submit Profile update
  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdateError("");
    setUpdateSuccess(false);

    try {
      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name, email, avatarUrl: avatarData }),
      });
      const data = await res.json();
      if (res.ok) {
        setUpdateSuccess(true);
        onRefreshUser();
        setTimeout(() => setUpdateSuccess(false), 3000);
      } else {
        setUpdateError(data.error || "Failed to update profile.");
      }
    } catch (err: any) {
      setUpdateError(err.message || "An error occurred.");
    }
  };

  // Submit password change
  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError("");
    setPwdSuccess(false);

    if (newPassword !== confirmPassword) {
      setPwdError("New password fields do not match.");
      return;
    }

    try {
      const res = await fetch("/api/user/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        setPwdSuccess(true);
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setTimeout(() => setPwdSuccess(false), 3000);
      } else {
        setPwdError(data.error || "Failed to change password.");
      }
    } catch (err: any) {
      setPwdError(err.message || "An error occurred.");
    }
  };

  // Hard Wipe accounts
  const handleResetData = async () => {
    if (!confirm("CRITICAL WARNING: This will permanently delete all your tasks, notes, Pomodoro records, and statistics. This cannot be undone! Are you absolutely sure?")) return;

    try {
      const res = await fetch("/api/user/reset", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        alert("Your account data was successfully wiped.");
        onLogout();
      } else {
        alert("Failed to reset account data.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div id="profile-view-container" className="max-w-4xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-500/10 to-transparent p-6 rounded-2xl border border-blue-500/10 flex flex-col md:flex-row items-center gap-6">
        <div className="relative">
          {avatarData ? (
            <img src={avatarData} alt="avatar" className="w-20 h-20 rounded-full object-cover border-4 border-white dark:border-gray-800 shadow-md" referrerPolicy="no-referrer" />
          ) : (
            <div className="w-20 h-20 rounded-full bg-blue-100 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center border-4 border-white dark:border-gray-800 shadow-md">
              <UserCircle2 size={40} />
            </div>
          )}
          <label className="absolute bottom-0 right-0 p-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-full cursor-pointer shadow transition" title="Upload Photo">
            <input type="file" onChange={handleAvatarUpload} className="hidden" accept="image/*" />
            <span className="text-[9px] font-black leading-none uppercase px-1">EDIT</span>
          </label>
        </div>

        <div className="text-center md:text-left space-y-1">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">{user?.name || "Active Champion"}</h2>
          <p className="text-xs text-gray-400 dark:text-gray-500">{user?.email}</p>
          <div className="flex flex-wrap gap-2.5 pt-2 justify-center md:justify-start">
            <span className="text-[10px] font-bold bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 px-2.5 py-1 rounded-lg">
              Level {user?.level || 1}
            </span>
            <span className="text-[10px] font-bold bg-orange-50 dark:bg-orange-950/30 text-orange-600 px-2.5 py-1 rounded-lg flex items-center gap-1">
              <Flame size={12} className="fill-orange-500" />
              <span>{user?.streak || 1} Day Streak</span>
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Profile Info Form */}
        <form onSubmit={handleProfileUpdate} className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-xs space-y-4">
          <h3 className="text-xs font-extrabold text-blue-500 uppercase tracking-wider flex items-center gap-1.5 border-b border-gray-50 dark:border-gray-850 pb-2">
            <UserCircle2 size={14} />
            <span>Profile Information</span>
          </h3>

          <div>
            <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full text-xs font-semibold bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-2.5 text-gray-850 dark:text-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full text-xs font-semibold bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-2.5 text-gray-850 dark:text-white focus:outline-none"
            />
          </div>

          {updateSuccess && (
            <p className="text-[11px] text-green-600 font-bold text-center">✔ Profile information updated!</p>
          )}
          {updateError && (
            <p className="text-[11px] text-red-500 font-bold text-center">❌ {updateError}</p>
          )}

          <button
            type="submit"
            id="profile-save-btn"
            className="w-full text-center py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition cursor-pointer"
          >
            Save Changes
          </button>
        </form>

        {/* Change Password Form */}
        <form onSubmit={handlePasswordChange} className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-xs space-y-4">
          <h3 className="text-xs font-extrabold text-blue-500 uppercase tracking-wider flex items-center gap-1.5 border-b border-gray-50 dark:border-gray-850 pb-2">
            <KeyRound size={14} />
            <span>Change Security Password</span>
          </h3>

          <div>
            <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full text-xs bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-2.5 dark:text-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">New Password</label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full text-xs bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-2.5 dark:text-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Confirm New Password</label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full text-xs bg-gray-50 dark:bg-gray-800 border-none rounded-xl px-4 py-2.5 dark:text-white focus:outline-none"
            />
          </div>

          {pwdSuccess && (
            <p className="text-[11px] text-green-600 font-bold text-center">✔ Password updated successfully!</p>
          )}
          {pwdError && (
            <p className="text-[11px] text-red-500 font-bold text-center">❌ {pwdError}</p>
          )}

          <button
            type="submit"
            id="password-change-btn"
            className="w-full text-center py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition cursor-pointer"
          >
            Update Security Password
          </button>
        </form>
      </div>

      {/* Danger Zone Account management */}
      <div className="bg-red-500/5 border border-red-500/10 rounded-2xl p-6 shadow-xs space-y-4">
        <h3 className="text-xs font-extrabold text-red-600 uppercase tracking-wider flex items-center gap-1.5 border-b border-red-500/10 pb-2">
          <ShieldAlert size={14} />
          <span>Danger & Account Management Zone</span>
        </h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 leading-normal">
          Wiping your data resets your entire profile metrics, deletes all current categories, removes list histories, and clears active XP thresholds.
        </p>

        <div className="flex gap-3">
          <button
            type="button"
            id="btn-hard-reset-data"
            onClick={handleResetData}
            className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
          >
            <Trash2 size={13} />
            <span>Hard Reset My Account Data</span>
          </button>
        </div>
      </div>
    </div>
  );
}
