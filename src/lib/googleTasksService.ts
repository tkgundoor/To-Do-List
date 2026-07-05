/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface GoogleTaskList {
  id: string;
  title: string;
  updated: string;
  selfLink: string;
}

export interface GoogleTask {
  id: string;
  title: string;
  updated: string;
  selfLink: string;
  notes?: string;
  status: "needsAction" | "completed";
  due?: string; // RFC 3339 formatted date-time string
  completed?: string; // RFC 3339 formatted date-time string
}

const BASE_URL = "https://tasks.googleapis.com/tasks/v1";

/**
 * Fetch all task lists for the authenticated user
 */
export async function getGoogleTaskLists(accessToken: string): Promise<GoogleTaskList[]> {
  const response = await fetch(`${BASE_URL}/users/@me/lists`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error?.message || `Failed to fetch task lists (status: ${response.status})`);
  }

  const data = await response.json();
  return data.items || [];
}

/**
 * Fetch all tasks in a specific task list
 */
export async function getGoogleTasks(
  accessToken: string,
  taskListId: string,
  showCompleted = true
): Promise<GoogleTask[]> {
  const params = new URLSearchParams({
    showCompleted: showCompleted.toString(),
    showHidden: "true",
  });

  const response = await fetch(`${BASE_URL}/lists/${taskListId}/tasks?${params}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error?.message || `Failed to fetch tasks (status: ${response.status})`);
  }

  const data = await response.json();
  return data.items || [];
}

/**
 * Create a new task in a specific task list
 */
export async function createGoogleTask(
  accessToken: string,
  taskListId: string,
  task: { title: string; notes?: string; due?: string; status?: "needsAction" | "completed" }
): Promise<GoogleTask> {
  const body: any = {
    title: task.title,
  };

  if (task.notes) {
    body.notes = task.notes;
  }

  if (task.due) {
    // Convert YYYY-MM-DD to RFC 3339 format (needs time part)
    body.due = `${task.due}T00:00:00.000Z`;
  }

  if (task.status) {
    body.status = task.status;
  }

  const response = await fetch(`${BASE_URL}/lists/${taskListId}/tasks`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error?.message || "Failed to create Google task");
  }

  return response.json();
}

/**
 * Update a task in a specific task list
 */
export async function updateGoogleTask(
  accessToken: string,
  taskListId: string,
  taskId: string,
  task: { title?: string; notes?: string; due?: string; status?: "needsAction" | "completed" }
): Promise<GoogleTask> {
  const body: any = {
    id: taskId,
  };

  if (task.title !== undefined) body.title = task.title;
  if (task.notes !== undefined) body.notes = task.notes;
  if (task.status !== undefined) body.status = task.status;

  if (task.due !== undefined) {
    body.due = task.due ? `${task.due}T00:00:00.000Z` : null;
  }

  const response = await fetch(`${BASE_URL}/lists/${taskListId}/tasks/${taskId}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error?.message || "Failed to update Google task");
  }

  return response.json();
}

/**
 * Delete a task in a specific task list
 */
export async function deleteGoogleTask(
  accessToken: string,
  taskListId: string,
  taskId: string
): Promise<void> {
  const response = await fetch(`${BASE_URL}/lists/${taskListId}/tasks/${taskId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error?.message || "Failed to delete Google task");
  }
}
