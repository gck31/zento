package com.zento.app.widget

import android.content.Context
import androidx.glance.GlanceId
import androidx.glance.action.ActionParameters
import androidx.glance.appwidget.action.ActionCallback
import androidx.glance.appwidget.updateAll

object WidgetActionParams {
    val TASK_ID = ActionParameters.Key<String>("task_id")
}

/** Marks a task complete optimistically on the widget and queues the mutation for Dexie. */
class CompleteTaskAction : ActionCallback {
    override suspend fun onAction(context: Context, glanceId: GlanceId, parameters: ActionParameters) {
        val taskId = parameters[WidgetActionParams.TASK_ID] ?: return
        WidgetStore.enqueueAndApplyAction(context, WidgetStore.ACTION_COMPLETE, taskId)
        ZentoGlanceWidget().updateAll(context)
    }
}
