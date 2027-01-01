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
    var solutions by mutableStateOf<List<Solution>>(emptyList()); private set
    var solutionDetails by mutableStateOf<SolutionDetails?>(null); private set
    var solutionsLoading by mutableStateOf(false); private set
    var openingSolutionId by mutableStateOf<String?>(null); private set
    var deletingSolutionId by mutableStateOf<String?>(null); private set
    var solutionsError by mutableStateOf(""); private set
    var deleteCandidate by mutableStateOf<Solution?>(null); private set
    var deleteError by mutableStateOf(""); private set
    private var deadline = 0L
    private var healthJob: Job? = null
    private var fetchJob: Job? = null
    private var timer: Job? = null
    private var solutionsJob: Job? = null
    private var solutionJob: Job? = null
    fun changeTheme(index: Int) { theme = index; prefs.edit().putInt("theme", index).apply() }
    fun navigate(value: String) {
        if (page == value) return
        if (page == "solutions") {
            solutionsJob?.cancel(); solutionJob?.cancel()
            solutionsLoading = false; openingSolutionId = null
            solutionDetails = null; selectedTask = null
            if (deletingSolutionId == null) { deleteCandidate = null; deleteError = "" }
        }
        page = value; saved["page"] = value
        if (value == "solutions" && ready) loadSolutions()
    }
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
                    if (ok) { ready = true; health = "Сервер готов"; if (page == "solutions") loadSolutions(); return@launch }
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
                if (page == "solutions") loadSolutions()
                deadline = 0; remaining = 0
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (failure: ApiFailure) {
                error = failure.message.orEmpty()
                if (failure.retryAfter > 0) { deadline = SystemClock.elapsedRealtime() + failure.retryAfter * 1000; remaining = failure.retryAfter }
            } catch (_: Exception) { error = "Не удалось загрузить вариант. Проверьте интернет или подключение к серверу." }
            finally { loading = false }
        }
    }
    fun loadSolutions() {
        if (!ready || solutionsLoading || deletingSolutionId != null) return
        solutionsJob = viewModelScope.launch {
            solutionsLoading = true; solutionsError = ""
            try { solutions = api.solutions() }
            catch (cancelled: CancellationException) { throw cancelled }
            catch (failure: Exception) {
                solutionsError = if (failure is ApiFailure && failure.status == 404) "История решений пока недоступна на сервере. Попробуйте позже."
                    else solutionError(failure, "Не удалось загрузить решения. Проверьте интернет и повторите попытку.")
            }
            finally { if (currentCoroutineContext().job == solutionsJob) solutionsLoading = false }
        }
    }
    fun openSolution(solution: Solution) {
        if (!ready || openingSolutionId != null || deletingSolutionId != null) return
        solutionJob = viewModelScope.launch {
            openingSolutionId = solution.id; solutionsError = ""; selectedTask = null
            try { solutionDetails = api.solution(solution.id) }
            catch (cancelled: CancellationException) { throw cancelled }
            catch (failure: Exception) { solutionsError = solutionError(failure, "Не удалось открыть решение. Проверьте интернет и повторите попытку.") }
            finally { if (currentCoroutineContext().job == solutionJob) openingSolutionId = null }
        }
    }
    fun closeSolution() { selectedTask = null; solutionDetails = null }
    fun askDelete(solution: Solution) { if (deletingSolutionId == null) { deleteError = ""; deleteCandidate = solution } }
    fun dismissDelete() { if (deletingSolutionId == null) { deleteCandidate = null; deleteError = "" } }
    fun deleteSolution() {
        val solution = deleteCandidate ?: return
        if (!ready || deletingSolutionId != null) return
        viewModelScope.launch {
            deletingSolutionId = solution.id; deleteError = ""
            try {
                try { api.deleteSolution(solution.id) }
                catch (failure: ApiFailure) { if (failure.status != 404) throw failure }
                solutions = solutions.filterNot { it.id == solution.id }
                if (solutionDetails?.solution?.id == solution.id) closeSolution()
                deleteCandidate = null
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (failure: Exception) { deleteError = solutionError(failure, "Не удалось удалить решение. Проверьте интернет и повторите попытку.") }
            finally { deletingSolutionId = null }
        }
    }
    private fun solutionError(failure: Exception, fallback: String): String = when ((failure as? ApiFailure)?.status) {
        403 -> "Решение недоступно с текущего IP-адреса. Обновите список."
        404 -> "Решение не найдено или вариант больше недоступен у источника."
        else -> if (failure is ApiFailure) failure.message ?: fallback else fallback
    }
}
