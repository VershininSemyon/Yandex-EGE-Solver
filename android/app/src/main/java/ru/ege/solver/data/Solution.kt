package ru.ege.solver.data

import java.time.OffsetDateTime
import org.json.JSONObject

data class Solution(val id: String, val provider: Provider, val variantId: String,
    val tasksCount: Int, val createdAt: String) {
    val createdAtMillis: Long get() = runCatching { OffsetDateTime.parse(createdAt).toInstant().toEpochMilli() }.getOrDefault(0)
}
data class SolutionDetails(val solution: Solution, val variant: Variant)

fun parseSolution(raw: JSONObject): Solution = Solution(
    raw.getString("id"),
    Provider.values().first { it.route == raw.getString("variant_type") },
    raw.getString("variant_id"),
    raw.getInt("tasks_count"),
    raw.getString("created_at"),
)

fun parseSolutionDetails(raw: JSONObject): SolutionDetails {
    val solution = parseSolution(raw.getJSONObject("variant"))
    return SolutionDetails(solution, parseVariant(raw.getJSONObject("tasks"), solution.provider))
}
