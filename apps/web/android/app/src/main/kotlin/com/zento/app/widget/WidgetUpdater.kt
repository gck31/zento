package com.zento.app.widget

import android.content.Context
import android.util.Log
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetManager
import androidx.glance.appwidget.state.updateAppWidgetState
import androidx.glance.state.PreferencesGlanceStateDefinition
import com.zento.app.R
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext

object WidgetUpdater {
    private const val TAG = "ZentoWidget"
    private val updateMutex = Mutex()

    val RENDER_TICK = longPreferencesKey("render_tick")
    val ACTIVE_PROFILE = stringPreferencesKey("active_profile")

    fun moodDrawableRes(mood: String, profile: String = WidgetStore.PERSONAL): Int {
        val isWork = profile == WidgetStore.WORK
        return when (mood) {
            "celebratory" -> if (isWork) R.drawable.img_panda_work_celebratory else R.drawable.img_panda_celebratory
            "happy" -> if (isWork) R.drawable.img_panda_work_happy else R.drawable.img_panda_happy
            "supportive" -> if (isWork) R.drawable.img_panda_work_supportive else R.drawable.img_panda_supportive
            "observative" -> if (isWork) R.drawable.img_panda_work_observative else R.drawable.img_panda_observative
            "sad" -> if (isWork) R.drawable.img_panda_work_sad else R.drawable.img_panda_sad
            "scolding" -> if (isWork) R.drawable.img_panda_work_scolding else R.drawable.img_panda_scolding
            "angry" -> if (isWork) R.drawable.img_panda_work_angry else R.drawable.img_panda_angry
            "devastated" -> if (isWork) R.drawable.img_panda_work_devastated else R.drawable.img_panda_devastated
            else -> if (isWork) R.drawable.img_panda_work_idle else R.drawable.img_panda_idle
        }
    }

    fun moodGradientRes(mood: String): Int = when (mood) {
        "celebratory" -> R.drawable.bg_widget_mood_celebratory
        "happy" -> R.drawable.bg_widget_mood_happy
        "sad", "devastated" -> R.drawable.bg_widget_mood_sad
        "scolding" -> R.drawable.bg_widget_mood_scolding
        "angry" -> R.drawable.bg_widget_mood_angry
        else -> R.drawable.bg_widget_mood_idle
    }

    suspend fun updateAllWidgets(context: Context) = withContext(Dispatchers.IO) {
        updateMutex.withLock {
            val appContext = context.applicationContext
            val manager = GlanceAppWidgetManager(appContext)
            val tick = System.currentTimeMillis()
            val profile = runCatching { WidgetStore.activeProfile(appContext) }
                .getOrDefault(WidgetStore.PERSONAL)

            refreshWidgetClass(appContext, manager, ZentoGlanceWidget(), ZentoGlanceWidget::class.java, tick, profile)
            refreshWidgetClass(appContext, manager, ZentoStreakWidget(), ZentoStreakWidget::class.java, tick, profile)
        }
    }

    private suspend fun <T : GlanceAppWidget> refreshWidgetClass(
        appContext: Context,
        manager: GlanceAppWidgetManager,
        widget: T,
        widgetClass: Class<T>,
        tick: Long,
        profile: String,
    ) {
        val ids = try {
            manager.getGlanceIds(widgetClass)
        } catch (t: Throwable) {
            Log.e(TAG, "getGlanceIds failed for ${widgetClass.simpleName}", t)
            emptyList()
        }

        for (id in ids) {
            try {
                updateAppWidgetState(appContext, PreferencesGlanceStateDefinition, id) { prefs ->
                    prefs.toMutablePreferences().apply {
                        this[RENDER_TICK] = tick
                        this[ACTIVE_PROFILE] = profile
                    }
                }
            } catch (t: Throwable) {
                Log.e(TAG, "updateAppWidgetState failed for ${widgetClass.simpleName} ($id)", t)
            }
            try {
                widget.update(appContext, id)
            } catch (t: Throwable) {
                Log.e(TAG, "widget.update failed for ${widgetClass.simpleName} ($id)", t)
            }
        }
    }
}
