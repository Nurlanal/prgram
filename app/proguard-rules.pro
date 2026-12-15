# kotlinx.serialization
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.AnnotationsKt
-keepclassmembers class kotlinx.serialization.json.** { *** Companion; }
-keepclasseswithmembers class kotlinx.serialization.json.** { kotlinx.serialization.KSerializer serializer(...); }
-keep,includedescriptorclasses class az.menimbudcem.app.**$$serializer { *; }
-keepclassmembers class az.menimbudcem.app.** { *** Companion; }
-keepclasseswithmembers class az.menimbudcem.app.** { kotlinx.serialization.KSerializer serializer(...); }

# Room entities
-keep class az.menimbudcem.app.data.model.** { *; }
