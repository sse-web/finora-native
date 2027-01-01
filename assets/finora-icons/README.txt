FINORA ICONS - React Native (Android)

DEFAULT ICON
1. Copy the "android" folder into your project root and allow overwrite.
2. In AndroidManifest.xml, <application> should have:
   android:icon="@mipmap/ic_launcher"
   android:roundIcon="@mipmap/ic_launcher_round"
3. Run: cd android && ./gradlew clean && cd .. && npx react-native run-android

play-store-512.png is for the Play Console listing.

LETTING USERS SWITCH ICONS (optional)
- Paste icon-switching-aliases.xml inside <application>.
- REMOVE the MAIN/LAUNCHER intent-filter from .MainActivity (keep other filters).
- To switch, a native module (or an icon-switching library) must enable one alias
  with PackageManager.setComponentEnabledSetting and disable the others.
- If you only want the default icon, ignore this section.
