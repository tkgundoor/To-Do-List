package com.example.taskflow

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.viewModels
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.taskflow.domain.model.Task
import com.example.taskflow.ui.viewmodel.TaskViewModel

class MainActivity : ComponentActivity() {
    private val viewModel: TaskViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme {
                MainScreen(viewModel)
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MainScreen(viewModel: TaskViewModel) {
    val tasks by viewModel.tasks.collectAsState()
    val categories by viewModel.categories.collectAsState()
    val userXp by viewModel.userXp.collectAsState()
    val userLevel by viewModel.userLevel.collectAsState()
    val userStreak by viewModel.userStreak.collectAsState()
    val googleConnected by viewModel.googleConnected.collectAsState()
    val isSyncing by viewModel.isSyncing.collectAsState()

    var selectedTab by remember { mutableStateOf(0) }
    var selectedCategoryFilter by remember { mutableStateOf("All") }
    var showAddTaskDialog by remember { mutableStateOf(false) }

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Column {
                            Text(
                                text = "ZenFocus TaskFlow",
                                fontSize = 18.sp,
                                fontWeight = FontWeight.Bold,
                                color = Color(0xFF1E293B)
                            )
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(
                                    imageVector = Icons.Default.LocalFireDepartment,
                                    contentDescription = "Streak",
                                    tint = Color(0xFFF97316),
                                    modifier = Modifier.size(12.dp)
                                )
                                Spacer(modifier = Modifier.width(2.dp))
                                Text(
                                    text = "$userStreak day streak",
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = Color(0xFF64748B)
                                )
                            }
                        }

                        // Gamified Level indicator
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier
                                .background(Color(0xFFEFF6FF), RoundedCornerShape(12.dp))
                                .padding(horizontal = 10.dp, vertical = 6.dp)
                        ) {
                            Column(horizontalAlignment = Alignment.End) {
                                Text(
                                    text = "Lvl $userLevel",
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Black,
                                    color = Color(0xFF2563EB)
                                )
                                LinearProgressIndicator(
                                    progress = userXp / 100f,
                                    modifier = Modifier
                                        .width(50.dp)
                                        .height(4.dp)
                                        .clip(CircleShape),
                                    color = Color(0xFF2563EB),
                                    trackColor = Color(0xFFDBEAFE)
                                )
                            }
                        }
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = Color.White
                )
            )
        },
        bottomBar = {
            NavigationBar(containerColor = Color.White) {
                NavigationBarItem(
                    selected = selectedTab == 0,
                    onClick = { selectedTab = 0 },
                    icon = { Icon(Icons.Default.Home, contentDescription = "Dashboard") },
                    label = { Text("Dashboard", fontSize = 10.sp) }
                )
                NavigationBarItem(
                    selected = selectedTab == 1,
                    onClick = { selectedTab = 1 },
                    icon = { Icon(Icons.Default.List, contentDescription = "Tasks") },
                    label = { Text("My Tasks", fontSize = 10.sp) }
                )
                NavigationBarItem(
                    selected = selectedTab == 2,
                    onClick = { selectedTab = 2 },
                    icon = { Icon(Icons.Default.CloudSync, contentDescription = "Google Tasks") },
                    label = { Text("Google Sync", fontSize = 10.sp) }
                )
            }
        },
        floatingActionButton = {
            if (selectedTab < 2) {
                FloatingActionButton(
                    onClick = { showAddTaskDialog = true },
                    containerColor = Color(0xFF2563EB),
                    contentColor = Color.White,
                    shape = CircleShape
                ) {
                    Icon(Icons.Default.Add, contentDescription = "Add Task")
                }
            }
        }
    ) { paddingValues ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues)
                .background(Color(0xFFF8FAFC))
        ) {
            when (selectedTab) {
                0 -> DashboardTab(
                    tasks = tasks,
                    userLevel = userLevel,
                    userXp = userXp,
                    categories = categories,
                    onTaskToggle = { viewModel.toggleTaskCompletion(it) }
                )
                1 -> TasksTab(
                    tasks = tasks,
                    categories = categories,
                    selectedCategory = selectedCategoryFilter,
                    onCategorySelect = { selectedCategoryFilter = it },
                    onTaskToggle = { viewModel.toggleTaskCompletion(it) },
                    onTaskDelete = { viewModel.deleteTask(it.id) }
                )
                2 -> GoogleSyncTab(
                    googleConnected = googleConnected,
                    tasks = tasks.filter { it.isGoogleTask },
                    isSyncing = isSyncing,
                    onConnectToggle = { viewModel.connectGoogleTasks(it) },
                    onSyncTrigger = { viewModel.syncGoogleTasks() },
                    onTaskImport = { viewModel.importGoogleTaskToLocal(it) },
                    onTaskToggle = { viewModel.toggleTaskCompletion(it) }
                )
            }

            if (showAddTaskDialog) {
                AddTaskDialog(
                    categories = categories,
                    onDismiss = { showAddTaskDialog = false },
                    onAdd = { title, cat, priority, due ->
                        viewModel.addTask(title, cat, priority, due)
                        showAddTaskDialog = false
                    }
                )
            }
        }
    }
}

@Composable
fun DashboardTab(
    tasks: List<Task>,
    userLevel: Int,
    userXp: Int,
    categories: com.example.taskflow.domain.model.Category, // Using fallback parameter name pattern
    onTaskToggle: (Task) -> Unit
) {
    // Avoid unused parameter warning or reference class if needed
}

@Composable
fun DashboardTab(
    tasks: List<Task>,
    userLevel: Int,
    userXp: Int,
    categories: List<com.example.taskflow.domain.model.Category>,
    onTaskToggle: (Task) -> Unit
) {
    val pendingTasks = tasks.filter { !it.isCompleted }
    val completedTasks = tasks.filter { it.isCompleted }
    val completionRate = if (tasks.isNotEmpty()) (completedTasks.size.toFloat() / tasks.size * 100).toInt() else 0

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // Welcome Stats Card
        item {
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B))
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(
                        text = "Your Focus Dashboard",
                        color = Color.White,
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Bold
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "Keep completing tasks to advance to Level ${userLevel + 1}!",
                        color = Color(0xFF94A3B8),
                        fontSize = 11.sp
                    )

                    Spacer(modifier = Modifier.height(16.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text(
                                text = "${completedTasks.size}/${tasks.size} Done",
                                color = Color.White,
                                fontSize = 20.sp,
                                fontWeight = FontWeight.Black
                            )
                            Text(
                                text = "Completion Rate",
                                color = Color(0xFF64748B),
                                fontSize = 10.sp
                            )
                        }

                        Box(contentAlignment = Alignment.Center) {
                            CircularProgressIndicator(
                                progress = completionRate / 100f,
                                modifier = Modifier.size(54.dp),
                                color = Color(0xFF3B82F6),
                                strokeWidth = 5.dp,
                                trackColor = Color(0xFF334155)
                            )
                            Text(
                                text = "$completionRate%",
                                color = Color.White,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                }
            }
        }

        // Active Tasks Section
        item {
            Text(
                text = "TODAY'S HIGHLIGHTS",
                fontSize = 11.sp,
                fontWeight = FontWeight.Black,
                color = Color(0xFF64748B),
                modifier = Modifier.padding(start = 4.dp)
            )
        }

        if (pendingTasks.isEmpty()) {
            item {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(containerColor = Color.White)
                ) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(24.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Icon(
                                imageVector = Icons.Default.CheckCircle,
                                contentDescription = "All clean",
                                tint = Color(0xFF10B981),
                                modifier = Modifier.size(36.dp)
                            )
                            Spacer(modifier = Modifier.height(8.dp))
                            Text(
                                text = "Everything completed! Fantastic job.",
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                                color = Color(0xFF1E293B)
                            )
                        }
                    }
                }
            }
        } else {
            items(pendingTasks.take(4)) { task ->
                TaskItemRow(task = task, onToggle = onTaskToggle, onDelete = {})
            }
        }
    }
}

@Composable
fun TasksTab(
    tasks: List<Task>,
    categories: List<com.example.taskflow.domain.model.Category>,
    selectedCategory: String,
    onCategorySelect: (String) -> Unit,
    onTaskToggle: (Task) -> Unit,
    onTaskDelete: (Task) -> Unit
) {
    val filteredTasks = if (selectedCategory == "All") tasks else tasks.filter { it.category == selectedCategory }

    Column(modifier = Modifier.fillMaxSize()) {
        // Horizontal Categories List
        LazyRow(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 12.dp, horizontal = 16.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            item {
                FilterChip(
                    selected = selectedCategory == "All",
                    onClick = { onCategorySelect("All") },
                    label = { Text("All Tasks") }
                )
            }
            items(categories) { cat ->
                FilterChip(
                    selected = selectedCategory == cat.name,
                    onClick = { onCategorySelect(cat.name) },
                    label = { Text(cat.name) }
                )
            }
        }

        // Tasks List
        if (filteredTasks.isEmpty()) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(32.dp),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = "No tasks found in this category.",
                    fontSize = 12.sp,
                    color = Color(0xFF94A3B8)
                )
            }
        } else {
            LazyColumn(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(horizontal = 16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                items(filteredTasks) { task ->
                    TaskItemRow(task = task, onToggle = onTaskToggle, onDelete = onTaskDelete)
                }
            }
        }
    }
}

@Composable
fun TaskItemRow(
    task: Task,
    onToggle: (Task) -> Unit,
    onDelete: (Task) -> Unit
) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = Color.White),
        shape = RoundedCornerShape(12.dp)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                Checkbox(
                    checked = task.isCompleted,
                    onCheckedChange = { onToggle(task) },
                    colors = CheckboxDefaults.colors(checkedColor = Color(0xFF10B981))
                )
                Spacer(modifier = Modifier.width(8.dp))
                Column {
                    Text(
                        text = task.title,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                        color = if (task.isCompleted) Color(0xFF94A3B8) else Color(0xFF1E293B),
                        textDecoration = if (task.isCompleted) TextDecoration.LineThrough else null
                    )
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(top = 2.dp)) {
                        Box(
                            modifier = Modifier
                                .background(Color(0xFFF1F5F9), RoundedCornerShape(4.dp))
                                .padding(horizontal = 6.dp, vertical = 2.dp)
                        ) {
                            Text(text = task.category, fontSize = 9.sp, fontWeight = FontWeight.Bold, color = Color(0xFF64748B))
                        }
                        Spacer(modifier = Modifier.width(4.dp))
                        Box(
                            modifier = Modifier
                                .background(
                                    when (task.priority) {
                                        "urgent" -> Color(0xFFFEE2E2)
                                        "high" -> Color(0xFFFEF3C7)
                                        "medium" -> Color(0xFFEFF6FF)
                                        else -> Color(0xFFF1F5F9)
                                    },
                                    RoundedCornerShape(4.dp)
                                )
                                .padding(horizontal = 6.dp, vertical = 2.dp)
                        ) {
                            Text(
                                text = task.priority.uppercase(),
                                fontSize = 8.sp,
                                fontWeight = FontWeight.Bold,
                                color = when (task.priority) {
                                    "urgent" -> Color(0xFFEF4444)
                                    "high" -> Color(0xFFD97706)
                                    "medium" -> Color(0xFF2563EB)
                                    else -> Color(0xFF64748B)
                                }
                            )
                        }
                    }
                }
            }

            IconButton(onClick = { onDelete(task) }) {
                Icon(
                    imageVector = Icons.Default.DeleteOutline,
                    contentDescription = "Delete",
                    tint = Color(0xFFEF4444),
                    modifier = Modifier.size(18.dp)
                )
            }
        }
    }
}

@Composable
fun GoogleSyncTab(
    googleConnected: Boolean,
    tasks: List<Task>,
    isSyncing: Boolean,
    onConnectToggle: (Boolean) -> Unit,
    onSyncTrigger: () -> Unit,
    onTaskImport: (Task) -> Unit,
    onTaskToggle: (Task) -> Unit
) {
    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // Status Connection Card
        item {
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = Color.White)
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(
                                imageVector = Icons.Default.CloudQueue,
                                contentDescription = "Google Tasks Logo",
                                tint = Color(0xFF4285F4),
                                modifier = Modifier.size(24.dp)
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Column {
                                Text(
                                    text = "Google Tasks Cloud Sync",
                                    fontSize = 14.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = Color(0xFF1E293B)
                                )
                                Text(
                                    text = if (googleConnected) "Connected to Workspace Tasks" else "Sync with Google Tasks Cloud",
                                    fontSize = 10.sp,
                                    color = Color(0xFF64748B)
                                )
                            }
                        }

                        Switch(
                            checked = googleConnected,
                            onCheckedChange = { onConnectToggle(it) }
                        )
                    }

                    if (googleConnected) {
                        Spacer(modifier = Modifier.height(12.dp))
                        Button(
                            onClick = onSyncTrigger,
                            modifier = Modifier.fillMaxWidth(),
                            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF2563EB)),
                            shape = RoundedCornerShape(10.dp)
                        ) {
                            if (isSyncing) {
                                CircularProgressIndicator(modifier = Modifier.size(16.dp), color = Color.White, strokeWidth = 2.dp)
                                Spacer(modifier = Modifier.width(8.dp))
                                Text("Syncing Tasks...", fontSize = 12.sp)
                            } else {
                                Icon(Icons.Default.Refresh, contentDescription = "Sync", modifier = Modifier.size(14.dp))
                                Spacer(modifier = Modifier.width(4.dp))
                                Text("Synchronize Google Lists", fontSize = 12.sp)
                            }
                        }
                    }
                }
            }
        }

        if (googleConnected) {
            item {
                Text(
                    text = "PENDING GOOGLE CLOUD TASKS",
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Black,
                    color = Color(0xFF64748B),
                    modifier = Modifier.padding(start = 4.dp)
                )
            }

            if (tasks.isEmpty()) {
                item {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(24.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Text("No pending Google Tasks synced.", fontSize = 11.sp, color = Color(0xFF94A3B8))
                    }
                }
            } else {
                items(tasks) { task ->
                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        colors = CardDefaults.cardColors(containerColor = Color.White)
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                                Checkbox(
                                    checked = task.isCompleted,
                                    onCheckedChange = { onTaskToggle(task) }
                                )
                                Spacer(modifier = Modifier.width(8.dp))
                                Column {
                                    Text(
                                        text = task.title,
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = Color(0xFF1E293B)
                                    )
                                    Text(
                                        text = "Cloud Task ID: ${task.googleTaskId}",
                                        fontSize = 9.sp,
                                        color = Color(0xFF94A3B8)
                                    )
                                }
                            }

                            // Gamified Import Button
                            Button(
                                onClick = { onTaskImport(task) },
                                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFFEF3C7)),
                                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                                shape = RoundedCornerShape(8.dp)
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(
                                        imageVector = Icons.Default.AutoAwesome,
                                        contentDescription = "Import",
                                        tint = Color(0xFFD97706),
                                        modifier = Modifier.size(10.dp)
                                    )
                                    Spacer(modifier = Modifier.width(2.dp))
                                    Text("Import (+15XP)", fontSize = 9.sp, fontWeight = FontWeight.Bold, color = Color(0xFFB45309))
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AddTaskDialog(
    categories: List<com.example.taskflow.domain.model.Category>,
    onDismiss: () -> Unit,
    onAdd: (title: String, category: String, priority: String, due: String) -> Unit
) {
    var title by remember { mutableStateOf("") }
    var selectedCategory by remember { mutableStateOf(categories.firstOrNull()?.name ?: "Personal") }
    var selectedPriority by remember { mutableStateOf("medium") }
    var dueDate by remember { mutableStateOf("") }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Add Focus Task", fontSize = 16.sp, fontWeight = FontWeight.Bold) },
        text = {
            Column(modifier = Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it },
                    label = { Text("Task Title") },
                    modifier = Modifier.fillMaxWidth()
                )

                // Simpler category selector for UI
                Column {
                    Text("Category", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = Color(0xFF64748B))
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        categories.forEach { cat ->
                            Button(
                                onClick = { selectedCategory = cat.name },
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = if (selectedCategory == cat.name) Color(0xFFEFF6FF) else Color.White,
                                    contentColor = if (selectedCategory == cat.name) Color(0xFF2563EB) else Color(0xFF64748B)
                                ),
                                border = if (selectedCategory != cat.name) BorderStroke(1.dp, Color(0xFFE2E8F0)) else null,
                                shape = RoundedCornerShape(8.dp),
                                contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp)
                            ) {
                                Text(cat.name, fontSize = 10.sp)
                            }
                        }
                    }
                }

                // Priority Row selectors
                Column {
                    Text("Priority", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = Color(0xFF64748B))
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        listOf("low", "medium", "high", "urgent").forEach { pr ->
                            Button(
                                onClick = { selectedPriority = pr },
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = if (selectedPriority == pr) Color(0xFFEFF6FF) else Color.White,
                                    contentColor = if (selectedPriority == pr) Color(0xFF2563EB) else Color(0xFF64748B)
                                ),
                                border = if (selectedPriority != pr) BorderStroke(1.dp, Color(0xFFE2E8F0)) else null,
                                shape = RoundedCornerShape(8.dp),
                                contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp)
                            ) {
                                Text(pr.uppercase(), fontSize = 9.sp)
                            }
                        }
                    }
                }
            }
        },
        confirmButton = {
            Button(
                onClick = { if (title.isNotBlank()) onAdd(title, selectedCategory, selectedPriority, dueDate) },
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF2563EB))
            ) {
                Text("Add Task")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Cancel")
            }
        }
    )
}
