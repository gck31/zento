package com.zento.app.widget

import android.content.ComponentName
import android.content.pm.PackageManager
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

    /** Stores the JSON snapshot ({ profile, profiles: { personal, work } }) and refreshes both widgets. */
    @PluginMethod
    fun setSnapshot(call: PluginCall) {
        val snapshot = call.getString("snapshot")
        if (snapshot.isNullOrEmpty()) {
            call.reject("snapshot is required")
            return
        }
        WidgetStore.saveSnapshot(context, snapshot, call.getString("profile") ?: WidgetStore.PERSONAL)
        refreshWidgets()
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

    /** Switches launcher activity-alias icon to match Panda's current mood without killing the app. */
    @PluginMethod
    fun setAppIconMood(call: PluginCall) {
        val mood = call.getString("mood") ?: "happy"
        val targetAlias = when (mood) {
            "celebratory" -> ALIAS_CELEBRATORY
            "sad" -> ALIAS_SAD
            "angry", "scolding" -> ALIAS_ANGRY
            else -> ALIAS_DEFAULT
        }

        val appContext = context.applicationContext
        val pm = appContext.packageManager
        val pkg = appContext.packageName

        val isAlreadyActive = ALL_ALIASES.all { alias ->
            val state = pm.getComponentEnabledSetting(ComponentName(pkg, alias))
            if (alias == targetAlias) {
                state == PackageManager.COMPONENT_ENABLED_STATE_ENABLED ||
                    (alias == ALIAS_DEFAULT && state == PackageManager.COMPONENT_ENABLED_STATE_DEFAULT)
            } else {
                state == PackageManager.COMPONENT_ENABLED_STATE_DISABLED ||
                    (alias != ALIAS_DEFAULT && state == PackageManager.COMPONENT_ENABLED_STATE_DEFAULT)
            }
        }

        if (!isAlreadyActive) {
            pm.setComponentEnabledSetting(
                ComponentName(pkg, targetAlias),
                PackageManager.COMPONENT_ENABLED_STATE_ENABLED,
                PackageManager.DONT_KILL_APP,
            )
            for (alias in ALL_ALIASES) {
                if (alias != targetAlias) {
                    pm.setComponentEnabledSetting(
                        ComponentName(pkg, alias),
                        PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
                        PackageManager.DONT_KILL_APP,
                    )
                }
            }
        }

        call.resolve(JSObject().put("alias", targetAlias).put("changed", !isAlreadyActive))
    }

    @PluginMethod
    fun refresh(call: PluginCall) {
        refreshWidgets()
        call.resolve()
    }

    private fun refreshWidgets() {
        val appContext = context.applicationContext
        scope.launch { WidgetUpdater.updateAllWidgets(appContext) }
    }

    companion object {
        private const val ALIAS_DEFAULT = "com.zento.app.MainActivityDefault"
        private const val ALIAS_CELEBRATORY = "com.zento.app.MainActivityCelebratory"
        private const val ALIAS_SAD = "com.zento.app.MainActivitySad"
        private const val ALIAS_ANGRY = "com.zento.app.MainActivityAngry"
        private val ALL_ALIASES = listOf(ALIAS_DEFAULT, ALIAS_CELEBRATORY, ALIAS_SAD, ALIAS_ANGRY)
    }
}
