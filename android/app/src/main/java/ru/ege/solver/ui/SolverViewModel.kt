package ru.ege.solver.ui

import android.app.Application
import android.os.SystemClock
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import androidx.compose.runtime.*
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.*
import ru.ege.solver.data.*

class SolverViewModel(app: Application, private val saved: SavedStateHandle) : AndroidViewModel(app) {
    private val prefs = app.getSharedPreferences("settings", 0)
    private val api = Api()
    var theme by mutableStateOf(prefs.getInt("theme", 0)); private set
    var provider by mutableStateOf(Provider.values()[saved.get<Int>("provider") ?: 0]); private set
    var query by mutableStateOf(saved.get<String>("query-${provider.name}") ?: ""); private set
    var password by mutableStateOf("")
    var variant by mutableStateOf<Variant?>(null); private set
    private val variants = mutableMapOf<Provider, Variant>()
    var selectedTask by mutableStateOf<Task?>(null)
    var loading by mutableStateOf(false); private set
    var error by mutableStateOf(""); private set
    var health by mutableStateOf("Проверяем подключение…"); private set
    var ready by mutableStateOf(false); private set
    var checking by mutableStateOf(false); private set
    var remaining by mutableStateOf(0L); private set
    var detailed by mutableStateOf(saved.get<Boolean>("detailed") ?: false); private set
    var page by mutableStateOf(saved.get<String>("page") ?: "solver"); private set
    private var deadline = 0L
    private var healthJob: Job? = null
    private var fetchJob: Job? = null
    private var timer: Job? = null
    fun changeTheme(index: Int) { theme = index; prefs.edit().putInt("theme", index).apply() }
    fun navigate(value: String) { page = value; saved["page"] = value }
    fun updateQuery(value: String) { query = value; saved["query-${provider.name}"] = value }
    fun details(value: Boolean) { detailed = value; saved["detailed"] = value }
    fun choose(value: Provider) {
        if (loading) return
        provider = value; saved["provider"] = value.ordinal
        query = saved.get<String>("query-${value.name}") ?: ""
        variant = variants[value]; selectedTask = null; error = ""
    }
    fun foreground(active: Boolean) {
        if (!active) { healthJob?.cancel(); checking = false; timer?.cancel(); return }
        timer?.cancel()
        timer = viewModelScope.launch { while (isActive) { remaining = ((deadline - SystemClock.elapsedRealtime()) / 1000).coerceAtLeast(0); delay(1000) } }
        connect()
    }
    fun connect() {
        healthJob?.cancel()
        healthJob = viewModelScope.launch {
            checking = true; ready = false
            val network = getApplication<Application>().getSystemService(ConnectivityManager::class.java)
            if (network.getNetworkCapabilities(network.activeNetwork)?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) != true) {
                health = "Нет подключения к интернету. Подключитесь к сети и нажмите «Повторить»."
                checking = false
                return@launch
            }
            val until = SystemClock.elapsedRealtime() + 120_000
            try {
                while (isActive && SystemClock.elapsedRealtime() < until) {
                    health = "Пробуждаем сервер. Обычно это занимает около минуты…"
                    val ok = try { api.health() } catch (cancelled: CancellationException) { throw cancelled } catch (_: Exception) { false }
                    if (ok) { ready = true; health = "Сервер готов"; return@launch }
                    delay(5000)
                }
                health = "Не удалось подключиться. Проверьте интернет и повторите попытку."
            } finally { checking = false }
        }
    }
    fun fetch() {
        if (loading || !ready) return
        if (query.isBlank()) { error = "Введите ID или ссылку на вариант"; return }
        if (remaining > 0 && password.isBlank()) return
        fetchJob = viewModelScope.launch {
            loading = true; error = ""; selectedTask = null
            try {
                val result = api.variant(provider, query, password)
                variant = result; variants[provider] = result
                deadline = 0; remaining = 0
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (failure: ApiFailure) {
                error = failure.message.orEmpty()
                if (failure.retryAfter > 0) { deadline = SystemClock.elapsedRealtime() + failure.retryAfter * 1000; remaining = failure.retryAfter }
            } catch (_: Exception) { error = "Не удалось загрузить вариант. Проверьте интернет или подключение к серверу." }
            finally { loading = false }
        }
    }
}
