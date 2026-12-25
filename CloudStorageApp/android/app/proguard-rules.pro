# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# Add any project specific keep options here:

# Preserve React Native native module classes and @ReactMethod entrypoints
-keepclassmembers class in.mspkapps.mystor.** {
    @com.facebook.react.bridge.ReactMethod <methods>;
}
-keep class in.mspkapps.mystor.FileHandlerPackage { *; }
-keep class in.mspkapps.mystor.FileHandlerModule { *; }

# Keep Google Sign-In & Play Services classes used via reflection
-keep class com.google.android.gms.auth.api.signin.** { *; }
-keep class com.google.android.gms.common.api.** { *; }
