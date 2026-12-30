package ru.ege.solver.data

import java.net.HttpURLConnection
import java.net.URL
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject

class ApiFailure(message: String, val retryAfter: Long = 0) : Exception(message)
class Api {
    private suspend fun request(url: String, password: String = "", health: Boolean = false): JSONObject = withContext(Dispatchers.IO) {
        val connection = URL(url).openConnection() as HttpURLConnection
        try {
            connection.connectTimeout = 10_000
            connection.readTimeout = if (health) 10_000 else 30_000
            connection.setRequestProperty("Accept", "application/json")
            connection.setRequestProperty("Cache-Control", "no-cache")
            if (password.isNotBlank()) connection.setRequestProperty("X-Rate-Limit-Skip-Password", password.trim())
            val status = connection.responseCode
            val stream = if (status in 200..299) connection.inputStream else connection.errorStream
            val body = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
            val json = runCatching { JSONObject(body) }.getOrNull()
            if (status == 429) throw ApiFailure("Лимит запросов исчерпан. Подождите или введите пароль безлимитного доступа.",
                RequestRules.retrySeconds(json?.optLong("retry_after_seconds"), connection.getHeaderField("Retry-After")))
            if (status !in 200..299) {
                val detail = json?.opt("detail")
                throw ApiFailure(if (detail is String) detail else "Сервер вернул ошибку $status. Попробуйте позже.")
            }
            json ?: throw ApiFailure("Сервер ещё запускается или вернул неожиданный ответ. Повторите подключение.")
        } finally { connection.disconnect() }
    }
    suspend fun health(): Boolean = request("${RequestRules.BASE}/api/health", health = true).optString("status") == "ok"
    suspend fun variant(provider: Provider, input: String, password: String): Variant = parseVariant(request(RequestRules.variantUrl(provider.route, input), password), provider)
}
