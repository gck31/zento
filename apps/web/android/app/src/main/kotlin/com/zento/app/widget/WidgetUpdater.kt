package com.zento.app.widget

import android.content.Context
import androidx.glance.appwidget.updateAll
import com.zento.app.R

object WidgetUpdater {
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

    suspend fun updateAllWidgets(context: Context) {
        val appContext = context.applicationContext
        ZentoGlanceWidget().updateAll(appContext)
        ZentoStreakWidget().updateAll(appContext)
    }
}
