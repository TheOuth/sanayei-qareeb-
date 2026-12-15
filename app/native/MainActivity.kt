package sd.sanayei.qareeb

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.ContentResolver
import android.content.Intent
import android.media.AudioAttributes
import android.net.Uri
import android.os.Build
import android.os.Bundle
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    /* يفتح الرابط في مهمة (Task) مستقلة كي يظهر تيك توك وغيره كتطبيقات منفصلة لا داخل زول قريب */
    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "sq/ext").setMethodCallHandler { call, result ->
            if (call.method == "open") {
                try {
                    val i = Intent(Intent.ACTION_VIEW, Uri.parse(call.arguments as String))
                    i.addCategory(Intent.CATEGORY_BROWSABLE)
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_MULTIPLE_TASK)
                    startActivity(i)
                    result.success(true)
                } catch (e: Exception) {
                    result.success(false)
                }
            } else result.notImplemented()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val nm = getSystemService(NotificationManager::class.java)
            fun mk(id: String, name: String, res: String) {
                val uri = Uri.parse(ContentResolver.SCHEME_ANDROID_RESOURCE + "://" + packageName + "/raw/" + res)
                val attrs = AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build()
                val ch = NotificationChannel(id, name, NotificationManager.IMPORTANCE_HIGH)
                ch.setSound(uri, attrs)
                ch.enableVibration(true)
                nm.createNotificationChannel(ch)
            }
            mk("sq_alerts", "إشعارات عامة", "sq_chime")
            mk("sq_request", "الطلبات والقبول", "sq_request")
        }
    }
}
