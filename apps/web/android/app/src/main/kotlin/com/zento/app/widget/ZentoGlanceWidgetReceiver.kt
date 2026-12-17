package com.zento.app.widget

import android.content.Context
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver

class ZentoGlanceWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = ZentoGlanceWidget()

    override fun onEnabled(context: Context) {
        super.onEnabled(context)
        ZentoWidgetRefreshWorker.schedule(context)
    }
}
