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
import androidx.glance.action.actionParametersOf
import androidx.glance.action.actionStartActivity
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.action.actionRunCallback
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.lazy.LazyColumn
import androidx.glance.appwidget.lazy.items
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

private data class BoardPalette(
    val bgRes: Int,
    val accent: Color,
    val accentText: Color,
    val btnText: Color,
    val label: String,
)

private val PERSONAL_BOARD = BoardPalette(
    bgRes = R.drawable.bg_board_personal,
    accent = Color(0xFF38BDF8),
    accentText = Color(0xFF34D399),
    btnText = Color(0xFF071A14),
    label = "Personal",
)
private val WORK_BOARD = BoardPalette(
    bgRes = R.drawable.bg_board_work,
    accent = Color(0xFF7C3AED),
    accentText = Color(0xFFA78BFA),
    btnText = Color.White,
    label = "Work",
)

private fun formatWindowTag(raw: String?): String? = when (raw) {
    "morning" -> "Morning"
    "afternoon" -> "Afternoon"
    "evening" -> "Evening"
    "night" -> "Tonight"
    else -> null
}

class ZentoGlanceWidget : GlanceAppWidget() {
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
            val palette = if (profile == WidgetStore.WORK) WORK_BOARD else PERSONAL_BOARD
            BoardWidgetContent(palette, profile, view)
        }
    }
}

@Composable
private fun BoardWidgetContent(p: BoardPalette, profile: String, v: WidgetStore.ProfileView) {
    val white = ColorProvider(Color.White)
    val muted = ColorProvider(Color(0xB8FFFFFF))
    val other = if (profile == WidgetStore.WORK) "Personal" else "Work"
    val moodColor = when (v.mood) {
        "devastated" -> ColorProvider(Color(0xFFFB7185))
        "angry", "scolding" -> ColorProvider(Color(0xFFFBBF24))
        "celebratory" -> ColorProvider(Color(0xFF34D399))
        else -> ColorProvider(p.accentText)
    }

    // Root Column has NO clickable() so child ActionCallback buttons and LazyColumn scroll are never intercepted.
    Column(
        modifier = GlanceModifier
            .fillMaxSize()
            .background(ImageProvider(p.bgRes))
            .cornerRadius(24.dp)
            .padding(12.dp),
    ) {
        Row(
            modifier = GlanceModifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Row(
                modifier = GlanceModifier
                    .defaultWeight()
                    .clickable(actionStartActivity<MainActivity>()),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Image(
                    provider = ImageProvider(WidgetUpdater.moodDrawableRes(v.mood, profile)),
                    contentDescription = "Panda ${v.mood}",
                    contentScale = ContentScale.Fit,
                    modifier = GlanceModifier.size(44.dp),
                )
                Spacer(GlanceModifier.width(8.dp))
                Column(modifier = GlanceModifier.defaultWeight()) {
                    Text(
                        text = "Zento · ${p.label}",
                        maxLines = 1,
                        style = TextStyle(color = white, fontSize = 14.sp, fontWeight = FontWeight.Bold),
                    )
                    Text(
                        text = "${v.streak}d streak · ${v.active} open",
                        maxLines = 1,
                        style = TextStyle(color = moodColor, fontSize = 11.sp, fontWeight = FontWeight.Medium),
                    )
                }
            }
            Spacer(GlanceModifier.width(8.dp))
            Box(
                modifier = GlanceModifier
                    .height(44.dp)
                    .background(ColorProvider(p.accent))
                    .cornerRadius(22.dp)
                    .padding(horizontal = 12.dp)
                    .clickable(actionRunCallback<ToggleProfileAction>()),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    text = "Switch $other",
                    maxLines = 1,
                    style = TextStyle(color = ColorProvider(p.btnText), fontSize = 11.sp, fontWeight = FontWeight.Bold),
                )
            }
        }

        Spacer(GlanceModifier.height(8.dp))

        if (v.tasks.isEmpty()) {
            Column(
                modifier = GlanceModifier
                    .fillMaxWidth()
                    .defaultWeight()
                    .clickable(actionStartActivity<MainActivity>()),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Image(
                    provider = ImageProvider(WidgetUpdater.moodDrawableRes(v.mood, profile)),
                    contentDescription = "Panda empty state",
                    contentScale = ContentScale.Fit,
                    modifier = GlanceModifier.size(84.dp),
                )
                Spacer(GlanceModifier.height(4.dp))
                Text(
                    text = if (v.headline.isNotBlank()) v.headline else "Clean slate in ${p.label}",
                    maxLines = 1,
                    style = TextStyle(
                        color = white,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                        textAlign = TextAlign.Center,
                    ),
                )
                Spacer(GlanceModifier.height(2.dp))
                Text(
                    text = "+ Tap to seal a new ${p.label.lowercase()} task",
                    maxLines = 1,
                    style = TextStyle(
                        color = ColorProvider(p.accentText),
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Medium,
                        textAlign = TextAlign.Center,
                    ),
                )
            }
        } else {
            LazyColumn(
                modifier = GlanceModifier
                    .fillMaxWidth()
                    .defaultWeight(),
            ) {
                items(v.tasks.take(WidgetStore.MAX_WIDGET_TASKS)) { task ->
                    val metaParts = buildList {
                        if (!task.goalTitle.isNullOrBlank()) {
                            val prefix = if (!task.stepLabel.isNullOrBlank()) "${task.goalTitle} · ${task.stepLabel}" else task.goalTitle
                            add(prefix)
                        }
                        formatWindowTag(task.dueWindow)?.let { add(it) }
                        if (task.snoozeCount > 0) add("Snoozed ${task.snoozeCount}x")
                    }
                    Column(
                        modifier = GlanceModifier
                            .fillMaxWidth()
                            .padding(bottom = 6.dp),
                    ) {
                        Row(
                            modifier = GlanceModifier
                                .fillMaxWidth()
                                .background(ImageProvider(R.drawable.bg_board_row))
                                .cornerRadius(14.dp)
                                .padding(start = 10.dp, end = 6.dp, top = 4.dp, bottom = 4.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Column(
                                modifier = GlanceModifier
                                    .defaultWeight()
                                    .padding(end = 6.dp)
                                    .clickable(actionStartActivity<MainActivity>()),
                            ) {
                                Text(
                                    text = task.title,
                                    maxLines = 1,
                                    style = TextStyle(color = white, fontSize = 12.sp, fontWeight = FontWeight.Medium),
                                )
                                if (metaParts.isNotEmpty()) {
                                    Text(
                                        text = metaParts.joinToString(" · "),
                                        maxLines = 1,
                                        style = TextStyle(color = muted, fontSize = 10.sp),
                                    )
                                }
                            }
                            if (task.id.isNotBlank()) {
                                Box(
                                    modifier = GlanceModifier
                                        .size(40.dp)
                                        .background(ColorProvider(Color(0x2834D399)))
                                        .cornerRadius(11.dp)
                                        .clickable(
                                            actionRunCallback<CompleteTaskAction>(
                                                actionParametersOf(WidgetActionParams.TASK_ID to task.id),
                                            ),
                                        ),
                                    contentAlignment = Alignment.Center,
                                ) {
                                    Text(
                                        text = "✓",
                                        style = TextStyle(
                                            color = ColorProvider(Color(0xFF34D399)),
                                            fontSize = 13.sp,
                                            fontWeight = FontWeight.Bold,
                                        ),
                                    )
                                }
                                Spacer(GlanceModifier.width(4.dp))
                                Box(
                                    modifier = GlanceModifier
                                        .size(40.dp)
                                        .background(ColorProvider(Color(0x28FBBF24)))
                                        .cornerRadius(11.dp)
                                        .clickable(
                                            actionRunCallback<SnoozeTaskAction>(
                                                actionParametersOf(WidgetActionParams.TASK_ID to task.id),
                                            ),
                                        ),
                                    contentAlignment = Alignment.Center,
                                ) {
                                    Text(
                                        text = "+1d",
                                        style = TextStyle(
                                            color = ColorProvider(Color(0xFFFBBF24)),
                                            fontSize = 11.sp,
                                            fontWeight = FontWeight.Bold,
                                        ),
                                    )
                                }
                            }
                        }
                    }
                }
            }

            Box(
                modifier = GlanceModifier
                    .fillMaxWidth()
                    .padding(top = 2.dp)
                    .clickable(actionStartActivity<MainActivity>()),
                contentAlignment = Alignment.CenterStart,
            ) {
                Text(
                    text = "${v.active} active · ${v.snoozed} snoozed · ${v.overdue} overdue",
                    maxLines = 1,
                    style = TextStyle(color = muted, fontSize = 11.sp),
                )
            }
        }
    }
}
