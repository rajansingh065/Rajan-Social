package expo.modules.jarvisbackground

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder

class JarvisMicService : Service() {
  companion object {
    const val ACTION_STOP = "expo.modules.jarvisbackground.STOP"
    const val ACTION_STOPPED = "expo.modules.jarvisbackground.STOPPED"
    private const val CHANNEL_ID = "jarvis_microphone"
    private const val NOTIFICATION_ID = 7314
  }

  override fun onCreate() {
    super.onCreate()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val channel = NotificationChannel(
        CHANNEL_ID,
        "JARVIS microphone",
        NotificationManager.IMPORTANCE_LOW
      ).apply {
        description = "Shows when hands-free voice listening is active."
        setShowBadge(false)
      }
      getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
    }
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == ACTION_STOP) {
      sendStoppedEvent()
      stopSelf()
      return START_NOT_STICKY
    }

    val stopIntent = Intent(this, JarvisMicService::class.java).apply { action = ACTION_STOP }
    val stopPendingIntent = PendingIntent.getService(
      this,
      7315,
      stopIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(this, CHANNEL_ID)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(this)
    }
    val notification: Notification = builder
      .setSmallIcon(android.R.drawable.ic_btn_speak_now)
      .setContentTitle("JARVIS microphone is active")
      .setContentText("Hands-free listening is on. Tap Stop to turn it off.")
      .setCategory(Notification.CATEGORY_SERVICE)
      .setOngoing(true)
      .addAction(android.R.drawable.ic_media_pause, "Stop", stopPendingIntent)
      .build()

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      startForeground(
        NOTIFICATION_ID,
        notification,
        ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
      )
    } else {
      startForeground(NOTIFICATION_ID, notification)
    }
    return START_NOT_STICKY
  }

  private fun sendStoppedEvent() {
    val stopped = Intent(ACTION_STOPPED).setPackage(packageName)
    sendBroadcast(stopped)
  }

  override fun onDestroy() {
    super.onDestroy()
    stopForeground(STOP_FOREGROUND_REMOVE)
  }

  override fun onBind(intent: Intent?): IBinder? = null
}
