# Nurpro release shrinking rules.
#
# FFmpegKit's native library (libffmpegkit.so) looks up Java classes and static
# methods by name over JNI (FFmpegKitConfig.log/statistics/safOpen/safClose, …).
# The AAR ships no consumer rules, so without these R8 strips them and the app
# crashes on startup.
-keep class com.antonkarpenko.ffmpegkit.** { *; }
-keep class com.arthenica.smartexception.** { *; }
-dontwarn com.antonkarpenko.ffmpegkit.**

# Keep native method bindings in general.
-keepclasseswithmembernames class * {
    native <methods>;
}

# package:jni (used by some plugins) is called from native code too.
-keep class com.github.dart_lang.jni.** { *; }
-keep class com.github.dart_lang.jni_flutter.** { *; }

# WorkManager / Room create the generated *_Impl database class by reflection
# ("Failed to create an instance of androidx.work.impl.WorkDatabase" otherwise).
-keep class * extends androidx.room.RoomDatabase { *; }
-keep class androidx.work.** { *; }
-keep class androidx.room.** { *; }

