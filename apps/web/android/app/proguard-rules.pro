# Add project specific ProGuard rules here.
# Preserve reflection-invoked Capacitor plugins, Glance widgets, ActionCallbacks, WorkManager workers, and MainActivity.
-keepattributes *Annotation*
-keep class com.zento.app.MainActivity { *; }
-keep class com.zento.app.widget.** { *; }
