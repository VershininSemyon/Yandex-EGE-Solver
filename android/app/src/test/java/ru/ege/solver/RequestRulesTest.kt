package ru.ege.solver

import org.junit.Assert.*
import org.junit.Test
import ru.ege.solver.data.RequestRules

class RequestRulesTest {
    @Test fun fullLinkIsOnePathParameter() {
        val url = RequestRules.variantUrl("kompege", "  https://kompege.ru/variant?kim=25223909  ")
        assertEquals("${RequestRules.BASE}/api/kompege/variants/https%3A%2F%2Fkompege.ru%2Fvariant%3Fkim%3D25223909", url)
    }
    @Test fun invalidOrMissingRetryUsesFallback() {
        assertEquals(3600L, RequestRules.retrySeconds(null, null))
        assertEquals(3600L, RequestRules.retrySeconds(-1, "invalid"))
        assertEquals(45L, RequestRules.retrySeconds(45, "90"))
        assertEquals(90L, RequestRules.retrySeconds(0, "90"))
    }
}
