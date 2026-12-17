package com.zento.app.widget

import android.content.Context
import androidx.glance.GlanceId
import androidx.glance.action.ActionParameters
import androidx.glance.appwidget.action.ActionCallback

/** Tap-to-toggle Personal <-> Work. Avoids horizontal swipes that OriginOS may intercept. */
class ToggleProfileAction : ActionCallback {
    override suspend fun onAction(context: Context, glanceId: GlanceId, parameters: ActionParameters) {
        WidgetStore.toggleProfile(context)
        WidgetUpdater.updateAllWidgets(context)
    }
}
