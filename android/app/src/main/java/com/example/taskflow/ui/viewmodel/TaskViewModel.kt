package com.example.taskflow.ui.viewmodel

import androidx.lifecycle.ViewModel
import com.example.taskflow.domain.model.Category
import com.example.taskflow.domain.model.Task
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.util.UUID

class TaskViewModel : ViewModel() {
    private val _tasks = MutableStateFlow<List<Task>>(emptyList())
    val tasks: StateFlow<List<Task>> = _tasks.asStateFlow()

    private val _categories = MutableStateFlow<List<Category>>(emptyList())
    val categories: StateFlow<List<Category>> = _categories.asStateFlow()

    // Gamification state flow values
    private val _userXp = MutableStateFlow(45)
    val userXp: StateFlow<Int> = _userXp.asStateFlow()

    private val _userLevel = MutableStateFlow(2)
    val userLevel: StateFlow<Int> = _userLevel.asStateFlow()

    private val _userStreak = MutableStateFlow(3)
    val userStreak: StateFlow<Int> = _userStreak.asStateFlow()

    private val _googleConnected = MutableStateFlow(false)
    val googleConnected: StateFlow<Boolean> = _googleConnected.asStateFlow()

    private val _isSyncing = MutableStateFlow(false)
    val isSyncing: StateFlow<Boolean> = _isSyncing.asStateFlow()

    init {
        // Initialize default categories matching Web ZenFocus
        _categories.value = listOf(
            Category(name = "Personal", color = "#3B82F6"),
            Category(name = "Work", color = "#10B981"),
            Category(name = "Fitness", color = "#F59E0B"),
            Category(name = "Education", color = "#8B5CF6")
        )

        // Initialize mock starter tasks
        _tasks.value = listOf(
            Task(title = "Morning meditation & stretch", category = "Fitness", priority = "high", isCompleted = true),
            Task(title = "Review Q2 quarterly reports", category = "Work", priority = "high"),
            Task(title = "Learn 5 new Spanish phrases", category = "Education", priority = "medium"),
            Task(title = "Clean the workspace desk", category = "Personal", priority = "low")
        )
    }

    fun addTask(title: String, category: String, priority: String, dueDate: String, description: String = "") {
        if (title.isBlank()) return
        val xp = when (priority) {
            "urgent" -> 30
            "high" -> 20
            "medium" -> 15
            else -> 10
        }
        val newTask = Task(
            title = title,
            category = category,
            priority = priority,
            dueDate = dueDate,
            description = description,
            xpReward = xp
        )
        _tasks.value = listOf(newTask) + _tasks.value
    }

    fun toggleTaskCompletion(task: Task) {
        val nextStatus = !task.isCompleted
        _tasks.value = _tasks.value.map {
            if (it.id == task.id) {
                it.copy(isCompleted = nextStatus)
            } else {
                it
            }
        }

        if (nextStatus) {
            // Reward XP and handle leveling logic
            val nextXp = _userXp.value + task.xpReward
            if (nextXp >= 100) {
                _userLevel.value += 1
                _userXp.value = nextXp - 100
            } else {
                _userXp.value = nextXp
            }
        } else {
            // Deduct XP
            val prevXp = _userXp.value - task.xpReward
            if (prevXp < 0 && _userLevel.value > 1) {
                _userLevel.value -= 1
                _userXp.value = 100 + prevXp
            } else {
                _userXp.value = maxOf(0, prevXp)
            }
        }
    }

    fun deleteTask(taskId: String) {
        _tasks.value = _tasks.value.filter { it.id != taskId }
    }

    fun connectGoogleTasks(connected: Boolean) {
        _googleConnected.value = connected
        if (connected) {
            syncGoogleTasks()
        }
    }

    fun syncGoogleTasks() {
        if (!_googleConnected.value) return
        _isSyncing.value = true
        // Simulate remote Google Tasks fetching and merging
        android.os.Handler(android.os.Looper.getMainLooper()).postDelayed({
            val googleFetchedTasks = listOf(
                Task(
                    id = UUID.randomUUID().toString(),
                    title = "Sync presentation with design lead",
                    category = "Work",
                    priority = "medium",
                    isGoogleTask = true,
                    googleTaskId = "g-task-1"
                ),
                Task(
                    id = UUID.randomUUID().toString(),
                    title = "Schedule dentist follow-up",
                    category = "Personal",
                    priority = "low",
                    isGoogleTask = true,
                    googleTaskId = "g-task-2"
                )
            )
            
            // Remove existing duplicate Google tasks and merge new ones
            val filteredCurrent = _tasks.value.filter { !it.isGoogleTask }
            _tasks.value = googleFetchedTasks + filteredCurrent
            _isSyncing.value = false
        }, 1500)
    }

    fun importGoogleTaskToLocal(task: Task) {
        _tasks.value = _tasks.value.map {
            if (it.id == task.id) {
                it.copy(isGoogleTask = false, xpReward = 15) // Convert to local fully gamified task
            } else {
                it
            }
        }
        // Special bonus XP for importing
        _userXp.value += 15
        if (_userXp.value >= 100) {
            _userLevel.value += 1
            _userXp.value -= 100
        }
    }
}
