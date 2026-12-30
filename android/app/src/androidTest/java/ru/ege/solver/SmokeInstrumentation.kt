package ru.ege.solver

import android.app.Instrumentation
import android.os.Bundle
import android.webkit.WebView
import android.webkit.WebViewClient
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import org.json.JSONObject
import ru.ege.solver.data.*

/** Device checks use Android's real JSON implementation and real WebView. */
class SmokeInstrumentation : Instrumentation() {
    override fun onCreate(arguments: Bundle?) { super.onCreate(arguments); start() }
    override fun onStart() {
        val report = Bundle()
        try {
            val yandex = parseVariant(JSONObject("""{"title":"Yandex","tasks":[{"ege_number":1,"task_id":"a","answers":["12","34"],"text":"Текст","solution":"Разбор"}]}"""), Provider.YANDEX)
            check(yandex.tasks.single().answers == listOf("12", "34"))
            val kompege = parseVariant(JSONObject("""{"description":"КИМ","tasks":[{"ege_number":27,"task_id":123,"key":"1 2\\n3 4","difficulty":2,"solve_text":"<p>Разбор</p>"}]}"""), Provider.KOMPEGE)
            check(kompege.tasks.single().info.contains("Сложность" to "Сложная"))
            check(kompege.tasks.single().solution == "<p>Разбор</p>")
            val school = parseVariant(JSONObject("""{"title":"Школково","tasks":[{"ege_number":2,"task_id":45,"answers":[],"solution":"<p>Геометрия</p>","sources":["ФИПИ"],"max_points":2}]}"""), Provider.SHKOLKOVO)
            check(school.tasks.single().info.contains("Источник" to "ФИПИ"))
            check(school.tasks.single().answers.isEmpty())
            for (provider in Provider.values()) {
                val filename = "live/${provider.route}.json"
                if (context.assets.list("live")?.contains("${provider.route}.json") == true) {
                    val real = context.assets.open(filename).bufferedReader().use { it.readText() }
                    check(parseVariant(JSONObject(real), provider).tasks.isNotEmpty()) { "Empty real variant: $provider" }
                }
            }
            val loaded = CountDownLatch(1)
            var web: WebView? = null
            var result = ""
            runOnMainSync {
                web = WebView(targetContext).apply {
                    settings.javaScriptEnabled = true
                    settings.allowFileAccess = false
                    settings.allowContentAccess = false
                    webViewClient = object : WebViewClient() {
                        override fun onPageFinished(view: WebView, url: String) {
                            val sample = JSONObject().put("html", false).put("text", "# Проверка\n\nФормула: $" + "x^2" + "$\n\n| A | B |\n|---|---|\n|1|2|\n\n<script>window.injected=true</script>")
                            view.evaluateJavascript("window.renderTask($sample)", null)
                            view.postDelayed({
                                view.evaluateJavascript("JSON.stringify({text:document.body.innerText,math:document.querySelectorAll('.katex').length,table:document.querySelectorAll('table').length,injected:window.injected===true})") { value -> result = value; loaded.countDown() }
                            }, 1500)
                        }
                    }
                    loadUrl("file:///android_asset/reader/index.html")
                }
            }
            check(loaded.await(45, TimeUnit.SECONDS)) { "Reader load timed out" }
            val decoded = org.json.JSONTokener(result).nextValue() as String
            val rendered = JSONObject(decoded)
            check(rendered.getString("text").contains("Проверка")) { decoded }
            check(rendered.getInt("math") > 0 && rendered.getInt("table") == 1) { decoded }
            check(!rendered.getBoolean("injected")) { "Raw script executed" }
            runOnMainSync { web?.destroy() }
            report.putString("stream", "PASS: three provider models, bundled WebView Markdown, KaTeX, tables, raw script rejection\n")
            finish(-1, report)
        } catch (failure: Throwable) {
            report.putString("stream", "FAIL: ${failure.stackTraceToString()}\n")
            finish(0, report)
        }
    }
}
