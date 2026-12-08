// Firebase connection for the Nurpro admin panel (remote content, users, stats).
//
// Fill these in from Firebase Console → Project settings → Your apps → Android
// app (az.nurpro.nurpro) → "SDK setup and configuration" / google-services.json:
//   apiKey            = client[0].api_key[0].current_key
//   appId             = client[0].client_info.mobilesdk_app_id
//   messagingSenderId = project_info.project_number
//   projectId         = project_info.project_id
//   storageBucket     = project_info.storage_bucket
//
// While apiKey is empty the app runs fully offline (no Firebase at all).
import 'package:firebase_core/firebase_core.dart';

class FirebaseConfig {
  FirebaseConfig._();

  static const apiKey = '';
  static const appId = '';
  static const messagingSenderId = '';
  static const projectId = '';
  static const storageBucket = '';

  static bool get isConfigured => apiKey.isNotEmpty && appId.isNotEmpty && projectId.isNotEmpty;

  static FirebaseOptions get options => const FirebaseOptions(
        apiKey: apiKey,
        appId: appId,
        messagingSenderId: messagingSenderId,
        projectId: projectId,
        storageBucket: storageBucket,
      );
}
