package ru.ege.solver.ui

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import ru.ege.solver.BuildConfig
import ru.ege.solver.data.*

@OptIn(ExperimentalMaterial3Api::class)
@Composable fun SolverApp(model: SolverViewModel) {
    BackHandler(enabled = model.selectedTask != null || model.page != "solver") {
        if (model.selectedTask != null) model.selectedTask = null
        else if (model.page == "solutions" && model.solutionDetails != null) model.closeSolution()
        else model.navigate("solver")
    }
    Scaffold(
        topBar = { TopAppBar(title = { Text(if (model.selectedTask != null) "Задание ${model.selectedTask!!.number}" else if (model.page == "solutions") "Мои решения" else "EGE Solver") },
            navigationIcon = { if (model.selectedTask != null || (model.page == "solutions" && model.solutionDetails != null)) TextButton(onClick = { if (model.selectedTask != null) model.selectedTask = null else model.closeSolution() }) { Text("Назад") } },
            actions = { if (model.selectedTask == null) TextButton(onClick = { model.navigate(if (model.page == "settings") "solver" else "settings") }) { Text(if (model.page == "settings") "Готово" else "Темы") } }) },
        bottomBar = { if (model.selectedTask == null) NavigationBar {
            listOf("solver" to "Варианты", "solutions" to "Мои решения", "help" to "О приложении").forEach { (id, label) ->
                NavigationBarItem(selected = model.page == id, onClick = { model.navigate(id) }, icon = { Text(when (id) { "solver" -> "≡"; "solutions" -> "◷"; else -> "?" }) }, label = { Text(label) })
            }
        } }
    ) { padding ->
        BoxWithConstraints(Modifier.fillMaxSize().padding(padding).imePadding().background(MaterialTheme.colorScheme.background)) {
            val width = if (maxWidth > 840.dp) 840.dp else maxWidth
            Box(Modifier.width(width).fillMaxHeight().align(Alignment.TopCenter)) {
                val task = model.selectedTask
                if (task != null) TaskReader(task, if (model.page == "solutions") model.solutionDetails?.solution?.provider ?: model.provider else model.provider)
                else when (model.page) {
                    "help" -> Help()
                    "settings" -> Settings(model)
                    "solutions" -> Solutions(model)
                    else -> Solver(model)
                }
            }
        }
    }
}
@Composable private fun Solver(model: SolverViewModel) {
    val focus = LocalFocusManager.current
    var accessOpen by rememberSaveable { mutableStateOf(false) }
    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        item {
            Text("Ваше пространство\nдля подготовки", style = MaterialTheme.typography.headlineLarge)
            Spacer(Modifier.height(8.dp))
            Text("Ответы и разборы в одном месте", color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        item {
            Card(Modifier.fillMaxWidth()) { Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                if (model.checking) LinearProgressIndicator(Modifier.fillMaxWidth())
                Text(model.health, style = MaterialTheme.typography.bodyMedium)
                if (!model.checking) TextButton(onClick = model::connect) { Text(if (model.ready) "Проверить подключение" else "Повторить") }
            } }
        }
        item {
            Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Provider.values().forEach { provider -> FilterChip(selected = model.provider == provider, enabled = !model.loading,
                    onClick = { model.choose(provider) }, label = { Text(provider.title) }) }
            }
        }
        item {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                OutlinedTextField(value = model.query, onValueChange = model::updateQuery, label = { Text(model.provider.hint) },
                    modifier = Modifier.fillMaxWidth(), singleLine = true, enabled = !model.loading,
                    keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search), keyboardActions = KeyboardActions(onSearch = { focus.clearFocus(); model.fetch() }))
                Button(onClick = { focus.clearFocus(); model.fetch() }, enabled = !model.loading && model.ready && (model.remaining == 0L || model.password.isNotBlank()), modifier = Modifier.fillMaxWidth().heightIn(min = 52.dp)) {
                    if (model.loading) { CircularProgressIndicator(Modifier.size(20.dp), strokeWidth = 2.dp); Spacer(Modifier.width(10.dp)) }
                    Text(if (model.loading) "Загружаем вариант…" else "Получить ответы")
                }
                TextButton(onClick = { accessOpen = !accessOpen }) { Text("Безлимитный доступ") }
                AnimatedVisibility(accessOpen || model.remaining > 0) { Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = model.password, onValueChange = { model.password = it }, modifier = Modifier.fillMaxWidth(),
                        singleLine = true, visualTransformation = PasswordVisualTransformation(), label = { Text("Пароль доступа") })
                    Text("Используйте выданный вам пароль. Приложение не принимает платежи.", style = MaterialTheme.typography.bodySmall)
                } }
                if (model.remaining > 0) Text("Лимит запросов · повтор через ${model.remaining / 3600} ч ${model.remaining / 60 % 60} мин ${model.remaining % 60} с", color = MaterialTheme.colorScheme.primary)
                if (model.error.isNotBlank()) Text(model.error, color = MaterialTheme.colorScheme.error)
            }
        }
        model.variant?.let { variant ->
            item {
                Column {
                    Text(variant.title, style = MaterialTheme.typography.headlineSmall)
                    Text("Заданий: ${variant.tasks.size}", style = MaterialTheme.typography.bodySmall)
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
                        Text("Подробности заданий", modifier = Modifier.weight(1f)); Switch(checked = model.detailed, onCheckedChange = model::details)
                    }
                    if (variant.tasks.isEmpty()) Text("В этом варианте нет заданий")
                }
            }
            itemsIndexed(variant.tasks, key = { index, task -> "${task.id}-$index" }) { _, task -> TaskCard(task, model.detailed) { model.selectedTask = task } }
        }
    }
}
@Composable internal fun TaskCard(task: Task, detailed: Boolean, onOpen: () -> Unit) {
    val clipboard = LocalClipboardManager.current
    Card(Modifier.fillMaxWidth()) { Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Text("Задание ${task.number}", style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
        if (task.answers.isEmpty()) Text("Ответ не найден", color = MaterialTheme.colorScheme.onSurfaceVariant)
        task.answers.forEach { answer ->
            Surface(color = MaterialTheme.colorScheme.primaryContainer, shape = MaterialTheme.shapes.small) {
                Text(answer.replace("\\n", "\n"), Modifier.fillMaxWidth().clickable { clipboard.setText(AnnotatedString(answer)) }.padding(12.dp), style = MaterialTheme.typography.titleMedium)
            }
        }
        if (detailed) {
            if (task.id.isNotBlank()) Text("ID: ${task.id}", style = MaterialTheme.typography.bodySmall)
            task.info.forEach { (label, value) -> Text("$label: $value", style = MaterialTheme.typography.bodySmall) }
        }
        if (task.text.isNotBlank() || task.solution.isNotBlank()) OutlinedButton(onClick = onOpen) { Text("Открыть разбор") }
    } }
}
@Composable private fun Settings(model: SolverViewModel) {
    LazyColumn(contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item { Text("Оформление", style = MaterialTheme.typography.headlineLarge) }
        itemsIndexed(themes) { index, theme ->
            Card(onClick = { model.changeTheme(index) }, modifier = Modifier.fillMaxWidth()) {
                Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                    Surface(color = Color(theme.accent), shape = MaterialTheme.shapes.small, modifier = Modifier.size(36.dp)) {}
                    Spacer(Modifier.width(14.dp)); Text(theme.name, Modifier.weight(1f)); RadioButton(selected = model.theme == index, onClick = { model.changeTheme(index) })
                }
            }
        }
        item { Text("Версия ${BuildConfig.VERSION_NAME} (${BuildConfig.VERSION_CODE})", style = MaterialTheme.typography.bodySmall) }
    }
}
@Composable private fun Help() {
    val providers = listOf(
        Triple("Yandex", "https://education.yandex.ru/ege/inf/collections/ecbde317-ebc9-46cc-8443-1d0f284e2ad4/task/1?start=1&from=assignment", "ecbde317-ebc9-46cc-8443-1d0f284e2ad4"),
        Triple("Kompege", "https://kompege.ru/variant?kim=25246763", "25246763"),
        Triple("Shkolkovo", "https://3.shkolkovo.online/solve-variant/mPHgPQDJdlNqJMQTklgmcGt/to-start", "mPHgPQDJdlNqJMQTklgmcGt")
    )
    LazyColumn(contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        item {
            Text("О приложении", style = MaterialTheme.typography.headlineLarge)
            Spacer(Modifier.height(20.dp))
            Text("1. Получение ответов", style = MaterialTheme.typography.titleLarge)
            Spacer(Modifier.height(8.dp))
            Text("Выберите платформу, вставьте ссылку или ID варианта и нажмите «Получить ответы». Можно получить только ответы или включить подробности и открыть разбор: условия, информацию и решения заданий. Нажатие на ответ копирует его.")
        }
        itemsIndexed(providers) { _, provider ->
            Card(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(provider.first, style = MaterialTheme.typography.titleLarge)
                    Text("Пример ссылки на вариант:")
                    androidx.compose.foundation.text.selection.SelectionContainer {
                        Text(provider.second, style = MaterialTheme.typography.bodySmall)
                    }
                    Text("Можно вставить только его ID:")
                    androidx.compose.foundation.text.selection.SelectionContainer {
                        Text(provider.third, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.primary)
                    }
                    Text("Для ${provider.first} доступны получение ответов и просмотр условий, информации и решений заданий, если они есть у источника.")
                }
            }
        }
        item {
            Card(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("2. Сохранение решений", style = MaterialTheme.typography.titleLarge)
                    Text("После получения ответов вариант автоматически сохраняется во вкладке «Мои решения». В списке указаны платформа, ID, число заданий и дата сохранения. Нажмите «Посмотреть», чтобы снова открыть ответы и доступные разборы, или «Удалить», чтобы убрать запись из истории. Просмотр сохранённых решений не расходует лимит получения ответов.")
                    Text("История привязана к внешнему IP-адресу. В одной сети сайт и приложение могут видеть общий список, а при смене сети список может измениться. Для просмотра нужен интернет: ответы повторно загружаются у источника.")
                }
            }
        }
        item {
            Card(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("3. Авторешение", style = MaterialTheme.typography.titleLarge)
                    Text("Авторешение в мобильном приложении недоступно. Отправить результат в аккаунт Yandex или Kompege можно на сайте EGE Solver через расширение EGE Connector на ноутбуке или ПК.")
                }
            }
        }
    }
}
