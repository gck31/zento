package com.zento.app.widget

import android.content.Context
import org.json.JSONObject

/** SharedPreferences-backed snapshot shared by the Capacitor plugin and the Glance widget. */
object WidgetStore {
    private const val PREFS = "zento_widget"
    private const val KEY_SNAPSHOT = "snapshot_json"
    private const val KEY_PROFILE = "active_profile"

    const val PERSONAL = "personal"
    const val WORK = "work"

    data class ProfileView(
        val active: Int,
        val snoozed: Int,
        val overdue: Int,
        val tasks: List<String>,
        val mood: String,
        val headline: String,
    )

    fun saveSnapshot(context: Context, json: String, profile: String) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putString(KEY_SNAPSHOT, json)
            .putString(KEY_PROFILE, normalize(profile))
            .apply()
    }

    fun snapshotJson(context: Context): String? =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_SNAPSHOT, null)

    fun activeProfile(context: Context): String =
        normalize(context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_PROFILE, PERSONAL))

    fun setProfile(context: Context, profile: String) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putString(KEY_PROFILE, normalize(profile)).apply()
    }

    fun toggleProfile(context: Context): String {
        val next = if (activeProfile(context) == WORK) PERSONAL else WORK
        setProfile(context, next)
        return next
    }

    fun viewFor(context: Context, profile: String): ProfileView {
        val empty = ProfileView(0, 0, 0, emptyList(), "idle", "Open Zento to sync your tasks")
        val raw = snapshotJson(context) ?: return empty
        return try {
            val p = JSONObject(raw).getJSONObject("profiles").getJSONObject(profile)
            val arr = p.optJSONArray("tasks")
            val tasks = (0 until (arr?.length() ?: 0)).map { arr!!.getString(it) }
            ProfileView(
                active = p.optInt("active"),
                snoozed = p.optInt("snoozed"),
                overdue = p.optInt("overdue"),
                tasks = tasks,
                mood = normalizeMood(p.optString("mood", "idle")),
                headline = p.optString("headline", ""),
            )
        } catch (e: Exception) {
            empty
        }
    }

    private fun normalize(p: String?): String = if (p == WORK) WORK else PERSONAL

    private fun normalizeMood(raw: String?): String = when (raw) {
        "celebratory", "party" -> "celebratory"
        "happy", "hyped" -> "happy"
        "sad", "dramatic_sad" -> "sad"
        "scolding", "side_eye" -> "scolding"
        "angry", "villain" -> "angry"
        else -> "idle"
    }
}
