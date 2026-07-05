package com.example.taskflow.domain.model

import java.util.UUID

data class Category(
    val id: String = UUID.randomUUID().toString(),
    val name: String,
    val color: String // Hex color representation
)

data class Task(
    val id: String = UUID.randomUUID().toString(),
    val title: String,
    val description: String = "",
    val category: String = "Personal",
    val priority: String = "medium", // low, medium, high, urgent
    val dueDate: String = "", // YYYY-MM-DD format
    val isCompleted: Boolean = false,
    val xpReward: Int = 15,
    val isGoogleTask: Boolean = false,
    val googleTaskId: String? = null
)
