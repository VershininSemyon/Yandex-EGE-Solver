package ru.ege.solver.ui

import android.annotation.SuppressLint
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.webkit.*
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import org.json.JSONObject
import ru.ege.solver.data.*

@SuppressLint("SetJavaScriptEnabled")
@Composable fun TaskReader(task: Task, provider: Provider) {
    var solution by rememberSaveable(task.id, task.number) { mutableStateOf(task.text.isBlank()) }
    val text = if (solution) task.solution else task.text
    var failed by remember(text) { mutableStateOf(false) }
    var retry by remember { mutableIntStateOf(0) }
    Column(Modifier.fillMaxSize()) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 12.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            if (task.text.isNotBlank()) FilterChip(selected = !solution, onClick = { solution = false }, label = { Text("Условие") })
            if (task.solution.isNotBlank()) FilterChip(selected = solution, onClick = { solution = true }, label = { Text("Решение") })
        }
        Box(Modifier.padding(horizontal = 12.dp)) {
            PdfExportButton(Variant("Задание ${task.number}", listOf(task)), provider, detailed = true)
        }
        if (failed) Row(Modifier.padding(12.dp)) {
            Text("Не удалось открыть разбор", Modifier.weight(1f)); TextButton(onClick = { failed = false; retry++ }) { Text("Повторить") }
        }
        key(text, retry) {
            AndroidView(modifier = Modifier.fillMaxSize(), factory = { context ->
                WebView(context).apply {
                    setBackgroundColor(Color.rgb(250, 250, 247))
                    settings.javaScriptEnabled = true
                    settings.allowFileAccess = false
                    settings.allowContentAccess = false
                    settings.domStorageEnabled = false
                    settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                    settings.builtInZoomControls = true
                    settings.displayZoomControls = false
                    settings.textZoom = (context.resources.configuration.fontScale * 100).toInt().coerceIn(80, 200)
                    webViewClient = object : WebViewClient() {
                        override fun onPageFinished(view: WebView, url: String) {
                            if (url != "file:///android_asset/reader/index.html") return
                            val payload = JSONObject().put("text", text).put("html", provider != Provider.YANDEX)
                            view.evaluateJavascript("window.renderTask($payload)", null)
                        }
                        override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                            if (request.isForMainFrame) failed = true
                        }
                        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                            val uri = request.url
                            if (uri.scheme == "https" || uri.scheme == "http") runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, uri)) }
                            return true
                        }
                    }
                    loadUrl("file:///android_asset/reader/index.html")
                }
            }, onRelease = { it.stopLoading(); it.destroy() })
        }
    }
}
