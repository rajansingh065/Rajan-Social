package expo.modules.jarvisbackground

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.content.ContextCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class JarvisBackgroundModule : Module() {
  private var stopReceiver: BroadcastReceiver? = null

  override fun definition() = ModuleDefinition {
    Name("JarvisBackground")
    Events("onStopped")

    OnCreate {
      val context = appContext.reactContext ?: return@OnCreate
      val receiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
          sendEvent("onStopped", emptyMap<String, Any>())
        }
      }
      stopReceiver = receiver
      ContextCompat.registerReceiver(
        context,
        receiver,
        IntentFilter(JarvisMicService.ACTION_STOPPED),
        ContextCompat.RECEIVER_NOT_EXPORTED
      )
    }

    OnDestroy {
      val context = appContext.reactContext
      val receiver = stopReceiver
      if (context != null && receiver != null) {
        try { context.unregisterReceiver(receiver) } catch (_: IllegalArgumentException) { }
      }
      stopReceiver = null
    }

    Function("start") {
      val context = requireNotNull(appContext.reactContext)
      val intent = Intent(context, JarvisMicService::class.java)
      ContextCompat.startForegroundService(context, intent)
      true
    }

    Function("stop") {
      val context = requireNotNull(appContext.reactContext)
      context.stopService(Intent(context, JarvisMicService::class.java))
    }

    Function("getLaunchableApps") {
      val context = requireNotNull(appContext.reactContext)
      val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
      @Suppress("DEPRECATION")
      val activities = context.packageManager.queryIntentActivities(intent, PackageManager.MATCH_ALL)
      activities
        .filter { it.activityInfo?.packageName != context.packageName }
        .distinctBy { it.activityInfo.packageName }
        .map { info ->
          mapOf(
            "name" to info.loadLabel(context.packageManager).toString(),
            "packageName" to info.activityInfo.packageName
          )
        }
        .sortedBy { (it["name"] as String).lowercase() }
    }

    Function("openApp") { packageName: String ->
      val context = requireNotNull(appContext.reactContext)
      val launchIntent = context.packageManager.getLaunchIntentForPackage(packageName)
        ?: return@Function false
      launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(launchIntent)
      true
    }
  }
}
