#!/usr/bin/env bash
# Source this before building Android:  source scripts/android-env.sh
# Finds JDK 21 (SDKMAN, /Library/Java, java_home) and the Android SDK, without touching global config.
_jdk=""
for c in "$HOME"/.sdkman/candidates/java/21*; do [ -x "$c/bin/java" ] && _jdk="$c"; done
[ -z "$_jdk" ] && _jdk="$(/usr/libexec/java_home -v 21 2>/dev/null || true)"
for c in "$HOME/Library/Android/sdk" "$HOME/Android/Sdk" "${ANDROID_HOME:-}"; do
  [ -n "$c" ] && [ -d "$c/platforms" ] || [ -d "$c/cmdline-tools" ] && _sdk="$c" && break
done
if [ -z "$_jdk" ]; then echo "JDK 21 not found (install Temurin 21)"; return 1 2>/dev/null || exit 1; fi
if [ -z "${_sdk:-}" ]; then echo "Android SDK not found (install Android Studio or cmdline-tools)"; return 1 2>/dev/null || exit 1; fi
export JAVA_HOME="$_jdk" ANDROID_HOME="$_sdk" ANDROID_SDK_ROOT="$_sdk"
export PATH="$JAVA_HOME/bin:$PATH"
echo "JAVA_HOME=$JAVA_HOME"; echo "ANDROID_HOME=$ANDROID_HOME"
