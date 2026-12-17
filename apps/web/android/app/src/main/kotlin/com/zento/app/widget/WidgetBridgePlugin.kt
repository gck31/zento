package com.zento.app.widget

import androidx.glance.appwidget.updateAll
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import org.json.JSONArray

@CapacitorPlugin(name = "WidgetBridge")
class WidgetBridgePlugin : Plugin() {
    private val scope = CoroutineScope(Dispatchers.Main)

    /** Stores the JSON snapshot ({ profile, profiles: { personal, work } }) and refreshes the widget. */
    @PluginMethod
    fun setSnapshot(call: PluginCall) {
        val snapshot = call.getString("snapshot")
        if (snapshot.isNullOrEmpty()) {
            call.reject("snapshot is required")
            return
        }
        WidgetStore.saveSnapshot(context, snapshot, call.getString("profile") ?: WidgetStore.PERSONAL)
        refreshWidget()
        call.resolve()
    }

    /** Lets the web app pick up a profile toggled from the home-screen widget. */
    @PluginMethod
    fun getProfile(call: PluginCall) {
        call.resolve(JSObject().put("profile", WidgetStore.activeProfile(context)))
    }

    /** Returns and atomically clears widget-queued complete/snooze actions for Dexie replay. */
    @PluginMethod
    fun drainPendingActions(call: PluginCall) {
        val raw = WidgetStore.drainPendingActions(context)
        val arr = try {
            JSONArray(raw)
        } catch (_: Exception) {
            JSONArray()
        }
        call.resolve(JSObject().put("actions", arr))
    }

    @PluginMethod
    fun refresh(call: PluginCall) {
        refreshWidget()
        call.resolve()
    }

    private fun refreshWidget() {
        val appContext = context.applicationContext
        scope.launch { ZentoGlanceWidget().updateAll(appContext) }
    }
}
