package com.zento.app.widget

import android.content.Context
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetManager
import androidx.glance.appwidget.state.updateAppWidgetState
import androidx.glance.state.PreferencesGlanceStateDefinition
import com.zento.app.R
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

object WidgetUpdater {
    val RENDER_TICK = longPreferencesKey("render_tick")
    val ACTIVE_PROFILE = stringPreferencesKey("active_profile")

    fun moodDrawableRes(mood: String): Int = when (mood) {
        "celebratory" -> R.drawable.ic_panda_celebratory
        "happy" -> R.drawable.ic_panda_happy
        "sad" -> R.drawable.ic_panda_sad
        "scolding" -> R.drawable.ic_panda_scolding
        "angry" -> R.drawable.ic_panda_angry
        else -> R.drawable.ic_panda_idle
    }

    fun moodGradientRes(mood: String): Int = when (mood) {
        "celebratory" -> R.drawable.bg_widget_mood_celebratory
        "happy" -> R.drawable.bg_widget_mood_happy
        "sad" -> R.drawable.bg_widget_mood_sad
        "scolding" -> R.drawable.bg_widget_mood_scolding
        "angry" -> R.drawable.bg_widget_mood_angry
        else -> R.drawable.bg_widget_mood_idle
    }

    suspend fun updateAllWidgets(context: Context) = withContext(Dispatchers.IO) {
        val appContext = context.applicationContext
        val manager = GlanceAppWidgetManager(appContext)
        val tick = System.currentTimeMillis()
        val profile = WidgetStore.activeProfile(appContext)

        refreshWidgetClass(appContext, manager, ZentoGlanceWidget(), ZentoGlanceWidget::class.java, tick, profile)
        refreshWidgetClass(appContext, manager, ZentoStreakWidget(), ZentoStreakWidget::class.java, tick, profile)
    }

    private suspend fun <T : GlanceAppWidget> refreshWidgetClass(
        appContext: Context,
        manager: GlanceAppWidgetManager,
        widget: T,
        widgetClass: Class<T>,
        tick: Long,
        profile: String,
    ) {
        for (id in manager.getGlanceIds(widgetClass)) {
            updateAppWidgetState(appContext, PreferencesGlanceStateDefinition, id) { prefs ->
                prefs.toMutablePreferences().apply {
                    this[RENDER_TICK] = tick
                    this[ACTIVE_PROFILE] = profile
                }
            }
            widget.update(appContext, id)
        }
    }
}
