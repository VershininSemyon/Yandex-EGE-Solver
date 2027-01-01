package ru.ege.solver.ui

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import java.time.OffsetDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.util.Locale
import ru.ege.solver.data.Solution
import ru.ege.solver.data.SolutionDetails

private fun solutionDate(value: String): String = runCatching {
    OffsetDateTime.parse(value).atZoneSameInstant(ZoneId.systemDefault()).format(
        DateTimeFormatter.ofLocalizedDateTime(FormatStyle.MEDIUM, FormatStyle.SHORT).withLocale(Locale("ru")))
}.getOrDefault(value)

@Composable fun Solutions(model: SolverViewModel) {
    val details = model.solutionDetails
    if (details != null) SavedSolutionContent(model, details)
    else LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        item {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Text("Мои решения", style = MaterialTheme.typography.headlineSmall, modifier = Modifier.weight(1f))
                TextButton(onClick = model::loadSolutions, enabled = model.ready && !model.solutionsLoading && model.openingSolutionId == null && model.deletingSolutionId == null) { Text("Обновить") }
            }
            Text("Варианты сохраняются автоматически после получения ответов. Список привязан к текущему IP-адресу и может измениться при смене сети.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        if (!model.ready) item {
            Card(Modifier.fillMaxWidth()) { Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                if (model.checking) LinearProgressIndicator(Modifier.fillMaxWidth())
                Text(model.health)
                if (!model.checking) TextButton(onClick = model::connect) { Text("Повторить подключение") }
            } }
        }
        if (model.solutionsLoading) item { LinearProgressIndicator(Modifier.fillMaxWidth()); Text("Загружаем решения…") }
        if (model.solutionsError.isNotBlank()) item { Text(model.solutionsError, color = MaterialTheme.colorScheme.error) }
        if (model.ready && !model.solutionsLoading && model.solutionsError.isBlank() && model.solutions.isEmpty()) item {
            Card(Modifier.fillMaxWidth()) { Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Пока нет сохранённых решений", style = MaterialTheme.typography.titleMedium)
                Text("Получите ответы на вариант — он появится здесь автоматически.")
            } }
        }
        items(model.solutions, key = { it.id }) { solution ->
            Card(Modifier.fillMaxWidth()) { Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Вариант ${solution.provider.title}", style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
                Text("ID: ${solution.variantId}", style = MaterialTheme.typography.bodyMedium)
                SolutionMetadata(solution)
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(onClick = { model.openSolution(solution) }, modifier = Modifier.weight(1f),
                        enabled = model.ready && !model.solutionsLoading && model.openingSolutionId == null && model.deletingSolutionId == null) {
                        if (model.openingSolutionId == solution.id) {
                            CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp)
                            Spacer(Modifier.width(8.dp))
                        }
                        Text(if (model.openingSolutionId == solution.id) "Загрузка…" else "Посмотреть")
                    }
                    OutlinedButton(onClick = { model.askDelete(solution) }, modifier = Modifier.weight(1f),
                        enabled = model.ready && !model.solutionsLoading && model.openingSolutionId == null && model.deletingSolutionId == null) { Text("Удалить", color = MaterialTheme.colorScheme.error) }
                }
            } }
        }
    }
    model.deleteCandidate?.let { solution ->
        AlertDialog(onDismissRequest = model::dismissDelete,
            title = { Text("Удалить решение?") },
            text = { Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Вариант ${solution.variantId} будет удалён из истории решений.")
                if (model.deleteError.isNotBlank()) Text(model.deleteError, color = MaterialTheme.colorScheme.error)
            } },
            confirmButton = { TextButton(onClick = model::deleteSolution, enabled = model.ready && model.deletingSolutionId == null) {
                Text(if (model.deletingSolutionId != null) "Удаляем…" else "Удалить решение")
            } },
            dismissButton = { TextButton(onClick = model::dismissDelete, enabled = model.deletingSolutionId == null) { Text("Отмена") } })
    }
}

@Composable private fun SolutionMetadata(solution: Solution) {
    Text("Заданий: ${solution.tasksCount} · ${solutionDate(solution.createdAt)}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
}

@Composable private fun SavedSolutionContent(model: SolverViewModel, details: SolutionDetails) {
    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        item {
            Text(details.variant.title, style = MaterialTheme.typography.headlineSmall)
            Spacer(Modifier.height(8.dp))
            Text("${details.solution.provider.title} · ID: ${details.solution.variantId}")
            SolutionMetadata(details.solution)
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Text("Подробности заданий", modifier = Modifier.weight(1f))
                Switch(checked = model.detailed, onCheckedChange = model::details)
            }
            OutlinedButton(onClick = { model.askDelete(details.solution) }, enabled = model.ready && model.deletingSolutionId == null) { Text("Удалить из моих решений", color = MaterialTheme.colorScheme.error) }
            if (details.variant.tasks.isEmpty()) Text("В этом варианте нет заданий")
        }
        itemsIndexed(details.variant.tasks, key = { index, task -> "${task.id}-$index" }) { _, task ->
            TaskCard(task, model.detailed) { model.selectedTask = task }
        }
    }
}
