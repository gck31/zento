package com.zento.app.widget

import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.action.actionParametersOf
import androidx.glance.action.actionStartActivity
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.action.actionRunCallback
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
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import com.zento.app.MainActivity
import com.zento.app.R

private data class Palette(val bg: Color, val card: Color, val accent: Color, val label: String)

private val PERSONAL_PALETTE = Palette(
    bg = Color(0xFF2D6A4F),
    card = Color(0x28FFFFFF),
    accent = Color(0xFF38BDF8),
    label = "Personal",
)
private val WORK_PALETTE = Palette(
    bg = Color(0xFF090B10),
    card = Color(0x227C3AED),
    accent = Color(0xFF7C3AED),
    label = "Work",
)

private fun moodDrawableRes(mood: String): Int = when (mood) {
    "celebratory" -> R.drawable.ic_panda_celebratory
    "happy" -> R.drawable.ic_panda_happy
    "sad" -> R.drawable.ic_panda_sad
    "scolding" -> R.drawable.ic_panda_scolding
    "angry" -> R.drawable.ic_panda_angry
    else -> R.drawable.ic_panda_idle
}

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
        "angry", "scolding" -> ColorProvider(Color(0xFFFBBF24))
        "celebratory" -> ColorProvider(Color(0xFF34D399))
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
            Image(
                provider = ImageProvider(moodDrawableRes(v.mood)),
                contentDescription = "Panda ${v.mood}",
                modifier = GlanceModifier.size(44.dp),
            )
            Spacer(GlanceModifier.width(8.dp))
            Column(modifier = GlanceModifier.defaultWeight()) {
                Text(
                    text = "Zento · ${p.label}",
                    style = TextStyle(color = white, fontSize = 14.sp, fontWeight = FontWeight.Bold),
                )
                Text(
                    text = "${v.streak}d streak · Panda: ${v.mood}",
                    maxLines = 1,
                    style = TextStyle(color = moodColor, fontSize = 11.sp, fontWeight = FontWeight.Medium),
                )
            }
            // >= 44dp tap target, button tap only (no horizontal swipe).
            Text(
                text = "Switch $other",
                style = TextStyle(color = ColorProvider(p.bg), fontSize = 11.sp, fontWeight = FontWeight.Bold),
                modifier = GlanceModifier
                    .height(44.dp)
                    .background(ColorProvider(p.accent))
                    .cornerRadius(22.dp)
                    .padding(horizontal = 12.dp, vertical = 13.dp)
                    .clickable(actionRunCallback<ToggleProfileAction>()),
            )
        }

        Spacer(GlanceModifier.height(6.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("${v.active} active", style = TextStyle(color = white, fontSize = 12.sp, fontWeight = FontWeight.Medium))
            Spacer(GlanceModifier.width(8.dp))
            Text("${v.snoozed} snoozed", style = TextStyle(color = muted, fontSize = 11.sp))
            Spacer(GlanceModifier.width(8.dp))
            Text("${v.overdue} overdue", style = TextStyle(color = muted, fontSize = 11.sp))
        }

        if (v.headline.isNotBlank()) {
            Spacer(GlanceModifier.height(2.dp))
            Text(v.headline, maxLines = 1, style = TextStyle(color = muted, fontSize = 11.sp))
        }

        Spacer(GlanceModifier.height(6.dp))
        v.tasks.take(3).forEach { task ->
            Row(
                modifier = GlanceModifier
                    .fillMaxWidth()
                    .padding(bottom = 4.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "• ${task.title}",
                    maxLines = 1,
                    style = TextStyle(color = white, fontSize = 12.sp),
                    modifier = GlanceModifier
                        .defaultWeight()
                        .padding(end = 6.dp)
                        .clickable(actionStartActivity<MainActivity>()),
                )
                if (task.id.isNotBlank()) {
                    Text(
                        text = "✓",
                        style = TextStyle(color = ColorProvider(Color(0xFF34D399)), fontSize = 13.sp, fontWeight = FontWeight.Bold),
                        modifier = GlanceModifier
                            .height(40.dp)
                            .background(ColorProvider(p.card))
                            .cornerRadius(12.dp)
                            .padding(horizontal = 12.dp, vertical = 10.dp)
                            .clickable(
                                actionRunCallback<CompleteTaskAction>(
                                    actionParametersOf(WidgetActionParams.TASK_ID to task.id),
                                ),
                            ),
                    )
                    Spacer(GlanceModifier.width(4.dp))
                    Text(
                        text = "+1d",
                        style = TextStyle(color = ColorProvider(Color(0xFFFBBF24)), fontSize = 11.sp, fontWeight = FontWeight.Bold),
                        modifier = GlanceModifier
                            .height(40.dp)
                            .background(ColorProvider(p.card))
                            .cornerRadius(12.dp)
                            .padding(horizontal = 10.dp, vertical = 11.dp)
                            .clickable(
                                actionRunCallback<SnoozeTaskAction>(
                                    actionParametersOf(WidgetActionParams.TASK_ID to task.id),
                                ),
                            ),
                    )
                }
            }
        }

        if (v.tasks.isEmpty()) {
            Text(
                text = "Tap to seal a new ${p.label.lowercase()} task.",
                maxLines = 2,
                style = TextStyle(color = muted, fontSize = 12.sp),
            )
        }
    }
}
