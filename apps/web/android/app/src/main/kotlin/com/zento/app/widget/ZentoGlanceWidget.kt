package com.zento.app.widget

import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.action.actionRunCallback
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import com.zento.app.MainActivity

private data class Palette(val bg: Color, val accent: Color, val label: String)

private val PERSONAL_PALETTE = Palette(Color(0xFF2D6A4F), Color(0xFF38BDF8), "Personal")
private val WORK_PALETTE = Palette(Color(0xFF090B10), Color(0xFF7C3AED), "Work")

class ZentoGlanceWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val profile = WidgetStore.activeProfile(context)
        val view = WidgetStore.viewFor(context, profile)
        val palette = if (profile == WidgetStore.WORK) WORK_PALETTE else PERSONAL_PALETTE
        provideContent { WidgetContent(palette, profile, view) }
    }
}

@Composable
private fun WidgetContent(p: Palette, profile: String, v: WidgetStore.ProfileView) {
    val white = ColorProvider(Color.White)
    val muted = ColorProvider(Color(0xCCFFFFFF))
    val other = if (profile == WidgetStore.WORK) "Personal" else "Work"
    val moodColor = when (v.mood) {
        "angry" -> ColorProvider(Color(0xFFFB7185))
        "scolding" -> ColorProvider(Color(0xFFFBBF24))
        else -> ColorProvider(p.accent)
    }

    Column(
        modifier = GlanceModifier
            .fillMaxSize()
            .background(ColorProvider(p.bg))
            .cornerRadius(24.dp)
            .padding(12.dp)
            .clickable(actionStartActivity<MainActivity>()),
    ) {
        Row(modifier = GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Text(
                text = "Zento · ${p.label}",
                style = TextStyle(color = white, fontSize = 15.sp, fontWeight = FontWeight.Bold),
                modifier = GlanceModifier.defaultWeight(),
            )
            // >= 44dp tap target, button tap only (no horizontal swipe).
            Text(
                text = "Switch to $other",
                style = TextStyle(color = ColorProvider(p.bg), fontSize = 12.sp, fontWeight = FontWeight.Bold),
                modifier = GlanceModifier
                    .height(44.dp)
                    .background(ColorProvider(p.accent))
                    .cornerRadius(22.dp)
                    .padding(horizontal = 14.dp, vertical = 12.dp)
                    .clickable(actionRunCallback<ToggleProfileAction>()),
            )
        }
        Spacer(GlanceModifier.height(6.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("${v.active} active", style = TextStyle(color = white, fontSize = 13.sp, fontWeight = FontWeight.Medium))
            Spacer(GlanceModifier.width(10.dp))
            Text("${v.snoozed} snoozed", style = TextStyle(color = muted, fontSize = 12.sp))
            Spacer(GlanceModifier.width(10.dp))
            Text("${v.overdue} overdue", style = TextStyle(color = muted, fontSize = 12.sp))
        }
        Spacer(GlanceModifier.height(4.dp))
        Text(
            text = "Panda: ${v.mood}",
            style = TextStyle(color = moodColor, fontSize = 12.sp, fontWeight = FontWeight.Medium),
        )
        v.tasks.take(3).forEach { title ->
            Text(
                text = "• $title",
                maxLines = 1,
                style = TextStyle(color = white, fontSize = 12.sp),
            )
        }
        if (v.tasks.isEmpty()) {
            Text(v.headline, maxLines = 2, style = TextStyle(color = muted, fontSize = 12.sp))
        }
    }
}
