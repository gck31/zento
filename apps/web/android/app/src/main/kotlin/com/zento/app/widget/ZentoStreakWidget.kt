package com.zento.app.widget

import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.datastore.preferences.core.Preferences
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.action.actionStartActivity
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.currentState
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.ContentScale
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.state.GlanceStateDefinition
import androidx.glance.state.PreferencesGlanceStateDefinition
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextAlign
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import com.zento.app.MainActivity
import com.zento.app.R

class ZentoStreakWidget : GlanceAppWidget() {
    override val stateDefinition: GlanceStateDefinition<*> = PreferencesGlanceStateDefinition

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        provideContent {
            val prefs = currentState<Preferences>()
            val renderTick = prefs[WidgetUpdater.RENDER_TICK] ?: 0L
            val prefProfile = prefs[WidgetUpdater.ACTIVE_PROFILE]
            val profile = runCatching {
                if (renderTick > 0L && prefProfile != null) {
                    prefProfile
                } else {
                    WidgetStore.activeProfile(context)
                }
            }.getOrDefault(WidgetStore.PERSONAL)
            val view = runCatching {
                WidgetStore.viewFor(context, profile)
            }.getOrElse { WidgetStore.emptyView() }
            StreakWidgetContent(profile, view)
        }
    }
}

private fun compactMoodLine(view: WidgetStore.ProfileView): String = when {
    view.overdue > 0 -> "${view.overdue} overdue · Tap to clear"
    view.active > 0 && view.completedToday == 0 && view.streak == 0 ->
        "${view.active} left · Start streak"
    view.active > 0 && view.completedToday == 0 && view.streak > 0 ->
        "${view.active} left · Keep ${view.streak}d alive"
    view.active > 0 && view.completedToday > 0 ->
        "${view.completedToday} done · ${view.active} left today"
    view.active == 0 && view.completedToday > 0 ->
        "All done today · Crushed it"
    else -> "No tasks yet · Tap to add"
}

@Composable
private fun StreakWidgetContent(profile: String, v: WidgetStore.ProfileView) {
    val white = ColorProvider(Color.White)
    val mutedWhite = ColorProvider(Color(0xF0FFFFFF))

    Column(
        modifier = GlanceModifier
            .fillMaxSize()
            .background(ImageProvider(WidgetUpdater.moodGradientRes(v.mood)))
            .cornerRadius(24.dp)
            .padding(top = 10.dp, start = 10.dp, end = 10.dp, bottom = 6.dp)
            .clickable(actionStartActivity<MainActivity>()),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Box(
            modifier = GlanceModifier
                .background(ImageProvider(R.drawable.bg_widget_pill_frosted))
                .cornerRadius(999.dp)
                .padding(horizontal = 9.dp, vertical = 2.dp),
            contentAlignment = Alignment.Center,
        ) {
            Text(
                text = "STREAK",
                maxLines = 1,
                style = TextStyle(
                    color = white,
                    fontSize = 9.sp,
                    fontWeight = FontWeight.Bold,
                ),
            )
        }
        Spacer(GlanceModifier.height(2.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Image(
                provider = ImageProvider(R.drawable.ic_streak_flame),
                contentDescription = "Streak flame",
                modifier = GlanceModifier.size(22.dp),
            )
            Spacer(GlanceModifier.width(4.dp))
            Text(
                text = "${v.streak}",
                style = TextStyle(
                    color = white,
                    fontSize = 30.sp,
                    fontWeight = FontWeight.Bold,
                ),
            )
        }
        Text(
            text = compactMoodLine(v),
            maxLines = 2,
            style = TextStyle(
                color = mutedWhite,
                fontSize = 11.sp,
                fontWeight = FontWeight.Medium,
                textAlign = TextAlign.Center,
            ),
            modifier = GlanceModifier.fillMaxWidth().padding(top = 1.dp),
        )
        Image(
            provider = ImageProvider(WidgetUpdater.moodDrawableRes(v.mood, profile)),
            contentDescription = "Panda ${v.mood}",
            contentScale = ContentScale.Fit,
            modifier = GlanceModifier.fillMaxWidth().defaultWeight().padding(top = 2.dp),
        )
    }
}
