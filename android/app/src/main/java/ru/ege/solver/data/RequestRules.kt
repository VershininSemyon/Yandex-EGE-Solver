package ru.ege.solver.data

import java.net.URLEncoder

object RequestRules {
    const val BASE = "https://yandex-ege-solver.onrender.com"
    fun variantUrl(route: String, input: String): String = "$BASE/api/$route/variants/${URLEncoder.encode(input.trim(), "UTF-8").replace("+", "%20")}"
    fun retrySeconds(bodySeconds: Long?, header: String?): Long =
        (bodySeconds?.takeIf { it > 0 } ?: header?.toLongOrNull()?.takeIf { it > 0 } ?: 3600L).coerceAtMost(86400L * 365)
}
