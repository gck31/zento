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
    val checkRingRes: Int,
    val accent: Color,
    val accentText: Color,
    val label: String,
)

private val PERSONAL_BOARD = BoardPalette(
    bgRes = R.drawable.bg_widget_board_personal,
    checkRingRes = R.drawable.bg_widget_check_ring_personal,
    accent = Color(0xFF2D6A4F),
    accentText = Color(0xFF34D399),
    label = "Personal",
)

private val WORK_BOARD = BoardPalette(
    bgRes = R.drawable.bg_widget_board_work,
    checkRingRes = R.drawable.bg_widget_check_ring_work,
    accent = Color(0xFF7C3AED),
    accentText = Color(0xFFA78BFA),
    label = "Work",
)

private val HAIRLINE_COLOR = Color(0x18FFFFFF)
private val MUTED_TEXT = Color(0xB3FFFFFF)
private val SUBTLE_TEXT = Color(0xA6FFFFFF)

private fun formatWindowTag(raw: String?): String? = when (raw) {
    "morning" -> "Morning"
    "afternoon" -> "Midday"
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
    val other = if (profile == WidgetStore.WORK) "Personal" else "Work"
    val moodColor = when (v.mood) {
        "devastated" -> ColorProvider(Color(0xFFFB7185))
        "angry", "scolding" -> ColorProvider(Color(0xFFFBBF24))
        "celebratory" -> ColorProvider(Color(0xFF34D399))
        else -> ColorProvider(p.accentText)
    }

    val cappedTasks = v.tasks.take(WidgetStore.MAX_WIDGET_TASKS)
    val dailyTasks = cappedTasks.filter { it.goalTitle.isNullOrBlank() }
    val goalTasks = cappedTasks.filter { !it.goalTitle.isNullOrBlank() }

    // Root Column has NO clickable() so child ActionCallback buttons and LazyColumn scroll are never intercepted.
    Column(
        modifier = GlanceModifier
            .fillMaxSize()
            .background(ImageProvider(p.bgRes))
            .cornerRadius(24.dp)
            .padding(horizontal = 14.dp, vertical = 12.dp),
    ) {
        // Frosted Obsidian Header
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
                    modifier = GlanceModifier.size(36.dp),
                )
                Spacer(GlanceModifier.width(9.dp))
                Column(modifier = GlanceModifier.defaultWeight()) {
                    Text(
                        text = p.label,
                        maxLines = 1,
                        style = TextStyle(color = white, fontSize = 15.sp, fontWeight = FontWeight.Bold),
                    )
                    Text(
                        text = "${v.active} open · ${v.streak} streak",
                        maxLines = 1,
                        style = TextStyle(color = moodColor, fontSize = 11.sp, fontWeight = FontWeight.Medium),
                    )
                }
            }
            Spacer(GlanceModifier.width(8.dp))
            Box(
                modifier = GlanceModifier
                    .height(44.dp)
                    .background(ImageProvider(R.drawable.bg_widget_pill_frosted))
                    .cornerRadius(22.dp)
                    .padding(horizontal = 13.dp)
                    .clickable(actionRunCallback<ToggleProfileAction>()),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    text = "$other ⇄",
                    maxLines = 1,
                    style = TextStyle(
                        color = white,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                    ),
                )
            }
        }

        Spacer(GlanceModifier.height(8.dp))
        Spacer(GlanceModifier.fillMaxWidth().height(1.dp).background(ColorProvider(HAIRLINE_COLOR)))

        if (cappedTasks.isEmpty()) {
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
                    modifier = GlanceModifier.size(76.dp),
                )
                Spacer(GlanceModifier.height(6.dp))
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
                items(dailyTasks) { task ->
                    HairlineTaskRow(task = task, palette = p, isGoalStep = false)
                }

                if (goalTasks.isNotEmpty()) {
                    item {
                        NextGoalStepDivider(accentText = p.accentText)
                    }
                    items(goalTasks) { task ->
                        HairlineTaskRow(task = task, palette = p, isGoalStep = true)
                    }
                }
            }

            Spacer(GlanceModifier.fillMaxWidth().height(1.dp).background(ColorProvider(HAIRLINE_COLOR)))
            Box(
                modifier = GlanceModifier
                    .fillMaxWidth()
                    .padding(top = 7.dp)
                    .clickable(actionStartActivity<MainActivity>()),
                contentAlignment = Alignment.CenterStart,
            ) {
                Text(
                    text = "${dailyTasks.size} daily · ${goalTasks.size} goal · ${v.overdue} overdue",
                    maxLines = 1,
                    style = TextStyle(color = ColorProvider(SUBTLE_TEXT), fontSize = 11.sp),
                )
            }
        }
    }
}

@Composable
private fun NextGoalStepDivider(accentText: Color) {
    Row(
        modifier = GlanceModifier
            .fillMaxWidth()
            .padding(top = 10.dp, bottom = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            modifier = GlanceModifier
                .size(6.dp)
                .background(ColorProvider(accentText))
                .cornerRadius(3.dp),
        ) {}
        Spacer(GlanceModifier.width(6.dp))
        Text(
            text = "NEXT GOAL STEP",
            maxLines = 1,
            style = TextStyle(
                color = ColorProvider(accentText),
                fontSize = 10.sp,
                fontWeight = FontWeight.Bold,
            ),
        )
        Spacer(GlanceModifier.width(8.dp))
        Spacer(
            GlanceModifier
                .defaultWeight()
                .height(1.dp)
                .background(ColorProvider(HAIRLINE_COLOR)),
        )
    }
}

@Composable
private fun HairlineTaskRow(
    task: WidgetStore.TaskEntry,
    palette: BoardPalette,
    isGoalStep: Boolean,
) {
    val white = ColorProvider(Color.White)
    val metaText = buildList {
        if (!task.goalTitle.isNullOrBlank()) {
            val goalLabel = if (!task.stepLabel.isNullOrBlank()) {
                "${task.goalTitle} · ${task.stepLabel}"
            } else {
                task.goalTitle
            }
            add(goalLabel)
        }
        formatWindowTag(task.dueWindow)?.let { add(it) }
        if (task.snoozeCount > 0) add("Snoozed ${task.snoozeCount}x")
    }.joinToString(" · ")

    Column(modifier = GlanceModifier.fillMaxWidth()) {
        Row(
            modifier = GlanceModifier
                .fillMaxWidth()
                .padding(vertical = 2.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            if (task.id.isNotBlank()) {
                Box(
                    modifier = GlanceModifier
                        .size(40.dp)
                        .clickable(
                            actionRunCallback<CompleteTaskAction>(
                                actionParametersOf(WidgetActionParams.TASK_ID to task.id),
                            ),
                        ),
                    contentAlignment = Alignment.Center,
                ) {
                    Image(
                        provider = ImageProvider(palette.checkRingRes),
                        contentDescription = "Complete ${task.title}",
                        modifier = GlanceModifier.size(20.dp),
                    )
                }
            } else {
                Spacer(GlanceModifier.width(8.dp))
            }

            Column(
                modifier = GlanceModifier
                    .defaultWeight()
                    .padding(horizontal = 4.dp)
                    .clickable(actionStartActivity<MainActivity>()),
            ) {
                Text(
                    text = task.title,
                    maxLines = 1,
                    style = TextStyle(color = white, fontSize = 14.sp, fontWeight = FontWeight.Medium),
                )
                if (metaText.isNotEmpty()) {
                    Text(
                        text = metaText,
                        maxLines = 1,
                        style = TextStyle(
                            color = ColorProvider(if (isGoalStep) palette.accentText else MUTED_TEXT),
                            fontSize = 11.sp,
                        ),
                    )
                }
            }

            if (task.id.isNotBlank()) {
                Box(
                    modifier = GlanceModifier
                        .size(40.dp)
                        .clickable(
                            actionRunCallback<SnoozeTaskAction>(
                                actionParametersOf(WidgetActionParams.TASK_ID to task.id),
                            ),
                        ),
                    contentAlignment = Alignment.Center,
                ) {
                    Box(
                        modifier = GlanceModifier
                            .width(34.dp)
                            .height(26.dp)
                            .background(ImageProvider(R.drawable.bg_widget_snooze_ghost))
                            .cornerRadius(10.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(
                            text = "+1d",
                            style = TextStyle(
                                color = ColorProvider(Color(0xD9FFFFFF)),
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Medium,
                            ),
                        )
                    }
                }
            }
        }
        Spacer(GlanceModifier.fillMaxWidth().height(1.dp).background(ColorProvider(HAIRLINE_COLOR)))
    }
}
