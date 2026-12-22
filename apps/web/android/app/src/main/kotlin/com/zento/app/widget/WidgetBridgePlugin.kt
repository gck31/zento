package com.zento.app.widget

import android.content.ClipData
import android.content.ComponentName
import android.content.Intent
import android.content.pm.PackageManager
import android.util.Log
import androidx.core.content.FileProvider
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.File
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineExceptionHandler
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import org.json.JSONArray

@CapacitorPlugin(name = "WidgetBridge")
class WidgetBridgePlugin : Plugin() {
    private val exceptionHandler = CoroutineExceptionHandler { _, throwable ->
        Log.e(TAG, "Unhandled widget coroutine error", throwable)
    }
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO + exceptionHandler)
    private var refreshJob: Job? = null

    /** Stores the JSON snapshot ({ profile, profiles: { personal, work } }) and refreshes both widgets. */
    @PluginMethod
    fun setSnapshot(call: PluginCall) {
        try {
            val snapshot = call.getString("snapshot")
            if (snapshot.isNullOrEmpty()) {
                call.reject("snapshot is required")
                return
            }
            WidgetStore.saveSnapshot(context, snapshot, call.getString("profile") ?: WidgetStore.PERSONAL)
            refreshWidgets()
            call.resolve()
        } catch (t: Throwable) {
            Log.e(TAG, "setSnapshot failed", t)
            call.resolve()
        }
    }

    /** Lets the web app pick up a profile toggled from the home-screen widget. */
    @PluginMethod
    fun getProfile(call: PluginCall) {
        try {
            call.resolve(JSObject().put("profile", WidgetStore.activeProfile(context)))
        } catch (t: Throwable) {
            Log.e(TAG, "getProfile failed", t)
            call.resolve(JSObject().put("profile", WidgetStore.PERSONAL))
        }
    }

    /** Returns and atomically clears widget-queued complete/snooze actions for Dexie replay. */
    @PluginMethod
    fun drainPendingActions(call: PluginCall) {
        try {
            val raw = WidgetStore.drainPendingActions(context)
            val arr = try {
                JSONArray(raw)
            } catch (_: Exception) {
                JSONArray()
            }
            call.resolve(JSObject().put("actions", arr))
        } catch (t: Throwable) {
            Log.e(TAG, "drainPendingActions failed", t)
            call.resolve(JSObject().put("actions", JSONArray()))
        }
    }

    /** Switches launcher activity-alias icon to match Panda's current mood and profile without killing the app. */
    @PluginMethod
    fun setAppIconMood(call: PluginCall) {
        try {
            val mood = call.getString("mood") ?: "happy"
            val profile = call.getString("profile") ?: WidgetStore.PERSONAL
            val isWork = profile == WidgetStore.WORK
            val targetAlias = when (mood) {
                "celebratory" -> if (isWork) ALIAS_WORK_CELEBRATORY else ALIAS_CELEBRATORY
                "sad", "devastated" -> if (isWork) ALIAS_WORK_SAD else ALIAS_SAD
                "angry", "scolding" -> if (isWork) ALIAS_WORK_ANGRY else ALIAS_ANGRY
                else -> if (isWork) ALIAS_WORK_DEFAULT else ALIAS_DEFAULT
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
        } catch (t: Throwable) {
            Log.e(TAG, "setAppIconMood failed", t)
            call.resolve(JSObject().put("alias", ALIAS_DEFAULT).put("changed", false))
        }
    }

    /** Writes a UTF-8 JSON backup to cacheDir and opens a FileProvider share/save chooser. */
    @PluginMethod
    fun exportBackupJson(call: PluginCall) {
        try {
            val json = call.getString("json")
            if (json.isNullOrEmpty()) {
                call.reject("Backup JSON payload is empty")
                return
            }
            val rawName = call.getString("filename") ?: "zento-backup.json"
            val baseName = rawName.substringAfterLast('/').substringAfterLast('\\')
                .replace(Regex("[^A-Za-z0-9._-]"), "_")
                .ifBlank { "zento-backup.json" }
            val safeName = if (baseName.endsWith(".json", ignoreCase = true)) baseName else "$baseName.json"

            val outFile = File(context.cacheDir, safeName)
            outFile.writeText(json, Charsets.UTF_8)

            val uri = FileProvider.getUriForFile(
                context,
                "${context.packageName}.fileprovider",
                outFile,
            )
            val sendIntent = Intent(Intent.ACTION_SEND).apply {
                type = "application/json"
                putExtra(Intent.EXTRA_STREAM, uri)
                putExtra(Intent.EXTRA_SUBJECT, safeName)
                putExtra(Intent.EXTRA_TITLE, safeName)
                clipData = ClipData.newRawUri(safeName, uri)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            val chooser = Intent.createChooser(sendIntent, "Export Zento Backup").apply {
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            val host = activity
            if (host != null && !host.isFinishing && !host.isDestroyed) {
                host.startActivity(chooser)
            } else {
                chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(chooser)
            }
            call.resolve(JSObject().put("shared", true).put("filename", safeName))
        } catch (t: Throwable) {
            Log.e(TAG, "exportBackupJson failed", t)
            call.reject(t.message ?: "Failed to export backup")
        }
    }

    @PluginMethod
    fun refresh(call: PluginCall) {
        try {
            refreshWidgets()
        } catch (t: Throwable) {
            Log.e(TAG, "refresh failed", t)
        }
        call.resolve()
    }

    override fun handleOnDestroy() {
        synchronized(this) {
            refreshJob?.cancel()
            refreshJob = null
        }
        scope.cancel()
        super.handleOnDestroy()
    }

    private fun refreshWidgets() {
        val appContext = context?.applicationContext ?: return
        synchronized(this) {
            refreshJob?.cancel()
            refreshJob = scope.launch {
                delay(REFRESH_DEBOUNCE_MS)
                try {
                    WidgetUpdater.updateAllWidgets(appContext)
                } catch (c: CancellationException) {
                    throw c
                } catch (t: Throwable) {
                    Log.e(TAG, "Widget refresh failed", t)
                }
            }
        }
    }

    companion object {
        private const val TAG = "ZentoWidget"
        private const val REFRESH_DEBOUNCE_MS = 250L
        private const val ALIAS_DEFAULT = "com.zento.app.MainActivityDefault"
        private const val ALIAS_CELEBRATORY = "com.zento.app.MainActivityCelebratory"
        private const val ALIAS_SAD = "com.zento.app.MainActivitySad"
        private const val ALIAS_ANGRY = "com.zento.app.MainActivityAngry"
        private const val ALIAS_WORK_DEFAULT = "com.zento.app.MainActivityWorkDefault"
        private const val ALIAS_WORK_CELEBRATORY = "com.zento.app.MainActivityWorkCelebratory"
        private const val ALIAS_WORK_SAD = "com.zento.app.MainActivityWorkSad"
        private const val ALIAS_WORK_ANGRY = "com.zento.app.MainActivityWorkAngry"
        private val ALL_ALIASES = listOf(
            ALIAS_DEFAULT,
            ALIAS_CELEBRATORY,
            ALIAS_SAD,
            ALIAS_ANGRY,
            ALIAS_WORK_DEFAULT,
            ALIAS_WORK_CELEBRATORY,
            ALIAS_WORK_SAD,
            ALIAS_WORK_ANGRY,
        )
    }
}
