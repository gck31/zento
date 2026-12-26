package com.zento.app.widget

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import java.util.TimeZone

/** SharedPreferences-backed snapshot and offline action queue shared by Capacitor and Glance. */
object WidgetStore {
    private const val PREFS = "zento_widget"
    private const val KEY_SNAPSHOT = "snapshot_json"
    private const val KEY_PROFILE = "active_profile"
    private const val KEY_PENDING_ACTIONS = "pending_actions_json"
    private const val SNOOZE_DAY_MS = 24L * 3600L * 1000L
    private const val IDLE_SAD_MS = 6L * 3600L * 1000L
    private const val FINAL_WINDOW_MS = 2L * 3600L * 1000L
    private const val FINAL_DAY_MS = 3L * 3600L * 1000L
    const val MAX_WIDGET_TASKS = 25

    const val PERSONAL = "personal"
    const val WORK = "work"
    const val ACTION_COMPLETE = "complete"
    const val ACTION_SNOOZE = "snooze"

    data class TaskEntry(
        val id: String,
        val title: String,
        val dueAt: String? = null,
        val dueWindow: String? = null,
        val snoozeCount: Int = 0,
        val goalTitle: String? = null,
        val stepLabel: String? = null,
    )

    data class ProfileView(
        val active: Int,
        val completedToday: Int,
        val snoozed: Int,
        val overdue: Int,
        val streak: Int,
        val tasks: List<TaskEntry>,
        val mood: String,
        val headline: String,
    )

    @Synchronized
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

    @Synchronized
    fun setProfile(context: Context, profile: String) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putString(KEY_PROFILE, normalize(profile)).apply()
    }

    @Synchronized
    fun toggleProfile(context: Context): String {
        val next = if (activeProfile(context) == WORK) PERSONAL else WORK
        setProfile(context, next)
        return next
    }

    fun emptyView(): ProfileView =
        ProfileView(0, 0, 0, 0, 0, emptyList(), "idle", "Open Zento to sync your tasks")

    fun viewFor(context: Context, profile: String): ProfileView {
        val empty = emptyView()
        val raw = snapshotJson(context) ?: return empty
        return try {
            val p = JSONObject(raw).getJSONObject("profiles").getJSONObject(profile)
            val arr = p.optJSONArray("tasks")
            val tasks = parseTasks(arr)
            ProfileView(
                active = p.optInt("active"),
                completedToday = p.optInt("completedToday", 0),
                snoozed = p.optInt("snoozed"),
                overdue = p.optInt("overdue"),
                streak = p.optInt("streak", 0),
                tasks = tasks,
                mood = normalizeMood(p.optString("mood", "idle")),
                headline = p.optString("headline", ""),
            )
        } catch (_: Exception) {
            empty
        }
    }

    @Synchronized
    fun enqueueAndApplyAction(context: Context, actionType: String, taskId: String) {
        if (taskId.isBlank()) return
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val nowMs = System.currentTimeMillis()
        val nowIso = formatIsoUtc(nowMs)
        val nextDueIso = formatIsoUtc(nowMs + SNOOZE_DAY_MS)

        val queue = try {
            JSONArray(prefs.getString(KEY_PENDING_ACTIONS, "[]"))
        } catch (_: Exception) {
            JSONArray()
        }
        queue.put(
            JSONObject()
                .put("type", actionType)
                .put("taskId", taskId)
                .put("timestamp", nowIso)
                .apply {
                    if (actionType == ACTION_SNOOZE) put("nextDueAt", nextDueIso)
                },
        )

        val editor = prefs.edit().putString(KEY_PENDING_ACTIONS, queue.toString())

        val rawSnapshot = prefs.getString(KEY_SNAPSHOT, null)
        if (!rawSnapshot.isNullOrBlank()) {
            try {
                val root = JSONObject(rawSnapshot)
                val profiles = root.optJSONObject("profiles")
                if (profiles != null) {
                    applyOptimisticToProfiles(profiles, actionType, taskId, nextDueIso, nowMs)
                    root.put("updatedAt", nowIso)
                    root.put("lastInteractionAt", nowIso)
                    editor.putString(KEY_SNAPSHOT, root.toString())
                }
            } catch (_: Exception) {
                // Keep queued action even if snapshot parsing fails.
            }
        }
        editor.apply()
    }

    @Synchronized
    fun drainPendingActions(context: Context): String {
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_PENDING_ACTIONS, "[]") ?: "[]"
        prefs.edit().remove(KEY_PENDING_ACTIONS).commit()
        return raw
    }

    @Synchronized
    fun recalculateTimeMoods(context: Context, nowMs: Long = System.currentTimeMillis()): Boolean {
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_SNAPSHOT, null) ?: return false
        return try {
            val root = JSONObject(raw)
            val profiles = root.optJSONObject("profiles") ?: return false
            val lastIso = root.optString("lastInteractionAt", root.optString("updatedAt", ""))
            val lastMs = parseIsoMillis(lastIso) ?: nowMs
            val idleHours = ((nowMs - lastMs) / 3600_000L).toInt()
            var changed = false

            for (key in listOf(PERSONAL, WORK)) {
                val p = profiles.optJSONObject(key) ?: continue
                val tasks = parseTasks(p.optJSONArray("tasks"))
                val active = p.optInt("active", tasks.size)

                var hasPastDay = false
                var hasTodayPassed = false
                var hasDueSoon = false
                var overdueFromTasks = 0

                for (t in tasks) {
                    val phase = classifyDuePhase(t.dueAt, t.dueWindow, nowMs)
                    when (phase) {
                        DuePhase.PAST_DAY -> {
                            hasPastDay = true
                            overdueFromTasks++
                        }
                        DuePhase.TODAY_PASSED -> {
                            hasTodayPassed = true
                            overdueFromTasks++
                        }
                        DuePhase.TODAY_FINAL_2H -> hasDueSoon = true
                        DuePhase.TODAY_ACTIVE, DuePhase.TODAY_LATER -> {
                            if (isInFinalDayHours(nowMs)) hasDueSoon = true
                        }
                        else -> Unit
                    }
                }

                val overdue = maxOf(p.optInt("overdue", 0), overdueFromTasks)
                val maxSnooze = tasks.maxOfOrNull { it.snoozeCount } ?: 0
                val currentMood = normalizeMood(p.optString("mood", "idle"))

                val nextMood = when {
                    active == 0 -> "celebratory"
                    active > 0 && hasPastDay -> "devastated"
                    active > 0 && (hasTodayPassed || overdue > 0) -> "angry"
                    active > 0 && maxSnooze >= 3 -> "scolding"
                    active > 0 && (hasDueSoon || (nowMs - lastMs) >= IDLE_SAD_MS) -> "sad"
                    else -> currentMood
                }
                val nextHeadline = when (nextMood) {
                    "devastated" -> "Missed a deadline from an earlier day."
                    "angry" -> "A time window slipped past today."
                    "sad" -> when {
                        hasDueSoon -> "Clock is winding down on today."
                        idleHours >= 6 -> "${idleHours}h of radio silence..."
                        else -> p.optString("headline")
                    }
                    else -> p.optString("headline")
                }

                if (overdue != p.optInt("overdue", 0) || nextMood != currentMood) {
                    p.put("overdue", overdue)
                    p.put("mood", nextMood)
                    p.put("headline", nextHeadline)
                    changed = true
                }
            }

            if (changed) {
                prefs.edit().putString(KEY_SNAPSHOT, root.toString()).apply()
            }
            changed
        } catch (_: Exception) {
            false
        }
    }

    private fun applyOptimisticToProfiles(
        profiles: JSONObject,
        actionType: String,
        taskId: String,
        nextDueIso: String,
        nowMs: Long,
    ) {
        for (key in listOf(PERSONAL, WORK)) {
            val p = profiles.optJSONObject(key) ?: continue
            val arr = p.optJSONArray("tasks") ?: continue
            var found = false
            val updatedArr = JSONArray()

            for (i in 0 until arr.length()) {
                val obj = arr.optJSONObject(i)
                if (obj == null) {
                    updatedArr.put(arr.get(i))
                    continue
                }
                if (obj.optString("id") != taskId) {
                    updatedArr.put(obj)
                    continue
                }
                found = true
                if (actionType == ACTION_COMPLETE) {
                    val nextActive = maxOf(0, p.optInt("active") - 1)
                    p.put("active", nextActive)
                    p.put("completedToday", p.optInt("completedToday", 0) + 1)
                    val phase = classifyDuePhase(obj.optString("dueAt"), obj.optString("dueWindow"), nowMs)
                    if (phase == DuePhase.PAST_DAY || phase == DuePhase.TODAY_PASSED) {
                        p.put("overdue", maxOf(0, p.optInt("overdue") - 1))
                    }
                    if (obj.optInt("snoozeCount") > 0) {
                        p.put("snoozed", maxOf(0, p.optInt("snoozed") - 1))
                    }
                    p.put("streak", maxOf(1, p.optInt("streak", 0)))
                } else if (actionType == ACTION_SNOOZE) {
                    val prevSnooze = obj.optInt("snoozeCount")
                    val phase = classifyDuePhase(obj.optString("dueAt"), obj.optString("dueWindow"), nowMs)
                    val wasOverdue = phase == DuePhase.PAST_DAY || phase == DuePhase.TODAY_PASSED
                    obj.put("snoozeCount", prevSnooze + 1)
                    obj.put("dueAt", nextDueIso)
                    if (prevSnooze == 0) p.put("snoozed", p.optInt("snoozed") + 1)
                    if (wasOverdue) p.put("overdue", maxOf(0, p.optInt("overdue") - 1))
                    updatedArr.put(obj)
                }
            }

            if (found) {
                p.put("tasks", updatedArr)
                val remaining = parseTasks(updatedArr)
                val active = p.optInt("active")
                val hasPastDay = remaining.any { classifyDuePhase(it.dueAt, it.dueWindow, nowMs) == DuePhase.PAST_DAY }
                val hasTodayPassed = remaining.any { classifyDuePhase(it.dueAt, it.dueWindow, nowMs) == DuePhase.TODAY_PASSED }
                val overdue = p.optInt("overdue")
                val maxSnooze = remaining.maxOfOrNull { it.snoozeCount } ?: 0
                val mood = when {
                    active == 0 -> "celebratory"
                    hasPastDay -> "devastated"
                    hasTodayPassed || overdue > 0 -> "angry"
                    maxSnooze >= 3 -> "scolding"
                    actionType == ACTION_COMPLETE || active <= 2 -> "happy"
                    else -> "idle"
                }
                p.put("mood", mood)
                if (active == 0) p.put("headline", "Zero open items. Clean slate.")
                break
            }
        }
    }

    private enum class DuePhase {
        NONE, PAST_DAY, TODAY_PASSED, TODAY_FINAL_2H, TODAY_ACTIVE, TODAY_LATER, FUTURE
    }

    private fun startOfLocalDay(ms: Long): Long {
        val cal = Calendar.getInstance()
        cal.timeInMillis = ms
        cal.set(Calendar.HOUR_OF_DAY, 0)
        cal.set(Calendar.MINUTE, 0)
        cal.set(Calendar.SECOND, 0)
        cal.set(Calendar.MILLISECOND, 0)
        return cal.timeInMillis
    }

    private fun windowHours(window: String?): Pair<Int, Int> = when (window) {
        "morning" -> 5 to 12
        "afternoon" -> 12 to 17
        "evening" -> 17 to 21
        else -> 21 to 24
    }

    private fun isInFinalDayHours(nowMs: Long): Boolean {
        val cal = Calendar.getInstance()
        cal.timeInMillis = nowMs
        cal.add(Calendar.DAY_OF_YEAR, 1)
        val tomorrowStart = startOfLocalDay(cal.timeInMillis)
        return nowMs >= tomorrowStart - FINAL_DAY_MS && nowMs < tomorrowStart
    }

    private fun classifyDuePhase(dueAt: String?, dueWindow: String?, nowMs: Long): DuePhase {
        val dueMs = parseIsoMillis(dueAt) ?: return DuePhase.NONE
        val todayStart = startOfLocalDay(nowMs)
        val dueDayStart = startOfLocalDay(dueMs)
        val dayDiff = Math.round((todayStart - dueDayStart).toDouble() / SNOOZE_DAY_MS.toDouble()).toInt()
        if (dayDiff >= 1) return DuePhase.PAST_DAY
        if (dayDiff < 0) return DuePhase.FUTURE

        val (startHour, endHour) = windowHours(dueWindow)
        val startCal = Calendar.getInstance().apply {
            timeInMillis = todayStart
            set(Calendar.HOUR_OF_DAY, startHour)
        }
        val endCal = Calendar.getInstance().apply {
            timeInMillis = todayStart
            if (endHour == 24) {
                add(Calendar.DAY_OF_YEAR, 1)
                set(Calendar.HOUR_OF_DAY, 0)
            } else {
                set(Calendar.HOUR_OF_DAY, endHour)
            }
        }
        val startMs = startCal.timeInMillis
        val endMs = endCal.timeInMillis
        return when {
            nowMs >= endMs -> DuePhase.TODAY_PASSED
            nowMs >= endMs - FINAL_WINDOW_MS -> DuePhase.TODAY_FINAL_2H
            nowMs >= startMs -> DuePhase.TODAY_ACTIVE
            else -> DuePhase.TODAY_LATER
        }
    }

    private fun parseTasks(arr: JSONArray?): List<TaskEntry> {
        if (arr == null) return emptyList()
        val limit = minOf(arr.length(), MAX_WIDGET_TASKS)
        return (0 until limit).mapNotNull { idx ->
            val obj = arr.optJSONObject(idx)
            if (obj != null) {
                TaskEntry(
                    id = obj.optString("id", ""),
                    title = obj.optString("title", ""),
                    dueAt = obj.optString("dueAt").takeIf { it.isNotBlank() && it != "null" },
                    dueWindow = obj.optString("dueWindow").takeIf { it.isNotBlank() && it != "null" },
                    snoozeCount = obj.optInt("snoozeCount", 0),
                    goalTitle = obj.optString("goalTitle").takeIf { it.isNotBlank() && it != "null" },
                    stepLabel = obj.optString("stepLabel").takeIf { it.isNotBlank() && it != "null" },
                )
            } else {
                arr.optString(idx).takeIf { it.isNotBlank() }?.let { TaskEntry(id = "", title = it) }
            }
        }
    }

    private fun formatIsoUtc(millis: Long): String {
        val fmt = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US)
        fmt.timeZone = TimeZone.getTimeZone("UTC")
        return fmt.format(Date(millis))
    }

    private fun parseIsoMillis(iso: String?): Long? {
        if (iso.isNullOrBlank() || iso == "null") return null
        val patterns = listOf(
            "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",
            "yyyy-MM-dd'T'HH:mm:ss'Z'",
            "yyyy-MM-dd'T'HH:mm:ss.SSSXXX",
            "yyyy-MM-dd'T'HH:mm:ssXXX",
        )
        for (pattern in patterns) {
            try {
                val fmt = SimpleDateFormat(pattern, Locale.US)
                fmt.timeZone = TimeZone.getTimeZone("UTC")
                val parsed = fmt.parse(iso)
                if (parsed != null) return parsed.time
            } catch (_: Exception) {
                // Try next ISO pattern.
            }
        }
        return null
    }

    private fun normalize(p: String?): String = if (p == WORK) WORK else PERSONAL

    private fun normalizeMood(raw: String?): String = when (raw) {
        "celebratory", "party" -> "celebratory"
        "happy", "hyped" -> "happy"
        "supportive" -> "supportive"
        "observative" -> "observative"
        "sad", "dramatic_sad" -> "sad"
        "scolding", "side_eye" -> "scolding"
        "angry", "villain" -> "angry"
        "devastated" -> "devastated"
        else -> "idle"
    }
}
