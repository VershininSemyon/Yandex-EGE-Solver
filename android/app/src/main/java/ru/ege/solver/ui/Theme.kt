package ru.ege.solver.ui

import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily

data class AppTheme(val name: String, val background: Long, val surface: Long, val accent: Long, val light: Boolean = false)
val themes = listOf(
    AppTheme("Обсерватория", 0xFF101321, 0xFF191C30, 0xFFC2B4FF),
    AppTheme("Атлантика", 0xFF0B1D26, 0xFF132A35, 0xFF88D9E5),
    AppTheme("Терракота", 0xFF201A18, 0xFF302522, 0xFFEFB18B),
    AppTheme("Ботаника", 0xFF141E19, 0xFF202C26, 0xFFB6D3A0),
    AppTheme("Жемчуг", 0xFFF4F3FF, 0xFFFFFFFF, 0xFF6254C7, true),
    AppTheme("Классика", 0xFFF3F4F6, 0xFFFFFFFF, 0xFF6366F1, true)
)
@Composable fun SolverTheme(index: Int, content: @Composable () -> Unit) {
    val theme = themes.getOrElse(index) { themes[0] }
    val colors = if (theme.light) lightColorScheme(primary = Color(theme.accent), background = Color(theme.background), surface = Color(theme.surface))
        else darkColorScheme(primary = Color(theme.accent), background = Color(theme.background), surface = Color(theme.surface))
    val base = Typography()
    MaterialTheme(colorScheme = colors, typography = base.copy(
        headlineLarge = base.headlineLarge.copy(fontFamily = if (index < 4) FontFamily.Serif else FontFamily.SansSerif),
        headlineSmall = base.headlineSmall.copy(fontFamily = if (index < 4) FontFamily.Serif else FontFamily.SansSerif)
    ), content = content)
}
