package ru.ege.solver.ui

import android.annotation.SuppressLint
import android.content.Context
import android.os.Bundle
import android.os.CancellationSignal
import android.os.ParcelFileDescriptor
import android.os.SystemClock
import android.print.*
import android.webkit.*
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import org.json.JSONArray
import org.json.JSONObject
import ru.ege.solver.data.*

private const val READER_URL = "file:///android_asset/reader/index.html"

internal fun pdfPayload(variant: Variant, provider: Provider, detailed: Boolean): JSONObject = JSONObject()
    .put("title", variant.title).put("source", provider.title)
    .put("html", provider != Provider.YANDEX).put("detailed", detailed)
    .put("tasks", JSONArray().apply {
        variant.tasks.forEach { task -> put(JSONObject()
            .put("number", task.number).put("id", task.id).put("answers", JSONArray(task.answers))
            .put("text", if (detailed) task.text else "").put("solution", if (detailed) task.solution else "")
            .put("info", JSONArray().apply { if (detailed) task.info.forEach { (label, value) -> put(JSONArray(listOf(label, value))) } })) }
    })

@Composable fun PdfExportButton(variant: Variant, provider: Provider, detailed: Boolean) {
    // Snapshot the document so changes in provider/details cannot alter a job.
    var document by remember { mutableStateOf<JSONObject?>(null) }
    OutlinedButton(onClick = { document = pdfPayload(variant, provider, detailed) }, enabled = variant.tasks.isNotEmpty()) {
        Text("Экспорт в PDF")
    }
    document?.let { payload -> PdfExportDialog(payload) { document = null } }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable private fun PdfExportDialog(payload: JSONObject, onDismiss: () -> Unit) {
    var error by remember { mutableStateOf("") }
    var printing by remember { mutableStateOf(false) }
    val currentDismiss by rememberUpdatedState(onDismiss)
    Dialog(onDismissRequest = { if (!printing) currentDismiss() },
        properties = DialogProperties(dismissOnBackPress = !printing, dismissOnClickOutside = false)) {
        Surface(shape = MaterialTheme.shapes.large) {
            Column(Modifier.padding(24.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                Text("Экспорт в PDF", style = MaterialTheme.typography.titleLarge)
                if (error.isNotBlank()) Text(error, color = MaterialTheme.colorScheme.error)
                else {
                    if (!printing) LinearProgressIndicator(Modifier.fillMaxWidth())
                    Text(if (printing) "В системном окне выберите «Сохранить как PDF»."
                        else "Подготавливаем документ: формулы, изображения и шрифты…")
                }
                // Keep the WebView attached and alive until the print adapter's
                // onFinish, including when the system print activity is visible.
                AndroidView(modifier = Modifier.fillMaxWidth().height(1.dp).alpha(0f), factory = { context ->
                    WebView(context).apply {
                        settings.javaScriptEnabled = true
                        settings.allowFileAccess = false
                        settings.allowContentAccess = false
                        settings.domStorageEnabled = false
                        settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                        settings.textZoom = 100
                        webViewClient = object : WebViewClient() {
                            private var requested = false
                            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) = true
                            override fun onReceivedError(view: WebView, request: WebResourceRequest, failure: WebResourceError) {
                                if (request.isForMainFrame) error = "Не удалось открыть документ. Закройте окно и повторите экспорт."
                            }
                            override fun onPageFinished(view: WebView, url: String) {
                                if (url != READER_URL || requested || error.isNotBlank()) return
                                requested = true
                                view.evaluateJavascript("window.renderExport($payload)", null)
                                val deadline = SystemClock.elapsedRealtime() + 40_000
                                fun checkReady() {
                                    if (view.tag == true || error.isNotBlank() || printing) return
                                    if (SystemClock.elapsedRealtime() > deadline) {
                                        error = "Подготовка PDF заняла слишком много времени. Проверьте интернет и повторите экспорт."
                                        return
                                    }
                                    view.evaluateJavascript("window.exportStatus") { result ->
                                        if (view.tag == true) return@evaluateJavascript
                                        val status = runCatching { JSONObject(result) }.getOrNull()
                                        when (status?.optString("state")) {
                                            "ready" -> {
                                                runCatching {
                                                    val manager = context.getSystemService(Context.PRINT_SERVICE) as? PrintManager
                                                        ?: throw IllegalStateException("Print service unavailable")
                                                    val title = "EGE Solver — ${payload.optString("title")}".take(120)
                                                    val adapter = view.createPrintDocumentAdapter(title)
                                                    printing = true
                                                    manager.print(title, FinishingPrintAdapter(adapter) { currentDismiss() },
                                                        PrintAttributes.Builder()
                                                            .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                                                            .setColorMode(PrintAttributes.COLOR_MODE_COLOR)
                                                            .setMinMargins(PrintAttributes.Margins(394, 394, 394, 394))
                                                            .build())
                                                }.onFailure {
                                                    printing = false
                                                    error = "Не удалось открыть сохранение PDF. Убедитесь, что системная служба печати включена."
                                                }
                                            }
                                            "error" -> error = status.optString("message", "Не удалось подготовить PDF")
                                            else -> view.postDelayed({ checkReady() }, 150)
                                        }
                                    }
                                }
                                view.postDelayed({ checkReady() }, 150)
                            }
                        }
                        loadUrl(READER_URL)
                    }
                }, onRelease = { view -> view.tag = true; view.stopLoading(); view.destroy() })
                if (!printing) TextButton(onClick = onDismiss) { Text(if (error.isBlank()) "Отмена" else "Закрыть") }
            }
        }
    }
}

/** Delegate to WebView's vector PDF renderer, and release it only after the
 * platform is finished (including cancellation from the print preview). */
private class FinishingPrintAdapter(private val delegate: PrintDocumentAdapter, private val finished: () -> Unit) : PrintDocumentAdapter() {
    override fun onStart() = delegate.onStart()
    override fun onLayout(oldAttributes: PrintAttributes?, newAttributes: PrintAttributes, cancellationSignal: CancellationSignal,
        callback: LayoutResultCallback, extras: Bundle?) = delegate.onLayout(oldAttributes, newAttributes, cancellationSignal, callback, extras)
    override fun onWrite(pages: Array<out PageRange>, destination: ParcelFileDescriptor, cancellationSignal: CancellationSignal,
        callback: WriteResultCallback) = delegate.onWrite(pages, destination, cancellationSignal, callback)
    override fun onFinish() { try { delegate.onFinish() } finally { finished() } }
}
