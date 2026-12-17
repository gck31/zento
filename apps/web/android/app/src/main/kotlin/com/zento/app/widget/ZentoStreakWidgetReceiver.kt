package com.zento.app.widget

import android.content.Context
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver

class ZentoStreakWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = ZentoStreakWidget()

    override fun onEnabled(context: Context) {
        super.onEnabled(context)
        ZentoWidgetRefreshWorker.schedule(context)
    }
}
