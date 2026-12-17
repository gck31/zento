# Add project specific ProGuard rules here.
# Preserve reflection-invoked Capacitor plugins, Glance widgets, ActionCallbacks, WorkManager workers, and MainActivity.
-keepattributes *Annotation*
-keep class com.zento.app.MainActivity { *; }
-keep class com.zento.app.widget.** { *; }

# Preserve Jetpack Glance 1.2 + DataStore Preferences classes & reflection entrypoints in R8 release builds.
-keep class androidx.glance.** { *; }
-keep class androidx.datastore.** { *; }
-keep class * extends androidx.glance.appwidget.GlanceAppWidget { *; }
-keep class * extends androidx.glance.appwidget.GlanceAppWidgetReceiver { *; }
-keep class * implements androidx.glance.appwidget.action.ActionCallback { *; }
