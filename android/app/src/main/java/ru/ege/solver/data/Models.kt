package ru.ege.solver.data

import org.json.JSONObject

enum class Provider(val title: String, val route: String, val hint: String) {
    YANDEX("Yandex", "yandex", "UUID или ссылка на вариант"),
    KOMPEGE("Kompege", "kompege", "ID или ссылка с параметром kim"),
    SHKOLKOVO("Школково", "shkolkovo", "Хеш или ссылка на вариант")
}
data class Task(val number: Int, val id: String, val answers: List<String>, val text: String,
    val solution: String, val info: List<Pair<String, String>>)
data class Variant(val title: String, val tasks: List<Task>)

fun parseVariant(raw: JSONObject, provider: Provider): Variant {
    val tasks = raw.optJSONArray("tasks") ?: error("Сервер вернул вариант без списка заданий")
    return Variant(raw.optString("title").ifBlank { raw.optString("description").ifBlank { "Вариант ${provider.title}" } },
        (0 until tasks.length()).map { i ->
            val item = tasks.getJSONObject(i)
            val answers = item.optJSONArray("answers")
            val values = if (answers != null) (0 until answers.length()).map { answers.get(it).toString() }
                else listOfNotNull(item.opt("key")?.takeUnless { it == JSONObject.NULL }?.toString()?.takeIf { it.isNotBlank() })
            val info = mutableListOf<Pair<String, String>>()
            fun add(label: String, key: String) { val value = item.opt(key); if (value != null && value != JSONObject.NULL && value.toString().isNotBlank()) info += label to value.toString() }
            add("Комментарий", "comment")
            if (provider == Provider.KOMPEGE) {
                val level = item.optInt("difficulty", -1)
                if (level in 0..3) info += "Сложность" to listOf("Лёгкая", "Средняя", "Сложная", "Очень сложная")[level]
            } else add("Сложность", "difficulty")
            val sources = item.optJSONArray("sources")
            if (sources != null && sources.length() > 0) info += "Источник" to (0 until sources.length()).joinToString { sources.getString(it) }
            if (item.optInt("max_points") > 0) add("Максимальный балл", "max_points")
            if (item.optBoolean("is_second_part")) info += "Часть" to "Вторая"
            Task(item.optInt("ege_number"), item.opt("task_id")?.takeUnless { it == JSONObject.NULL }?.toString().orEmpty(),
                values, item.optString("text"), item.optString("solution").ifBlank { item.optString("solve_text") }, info)
        })
}
