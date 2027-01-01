package app.nhipvi.updates

import com.google.android.play.core.appupdate.AppUpdateManagerFactory
import com.google.android.play.core.install.model.UpdateAvailability
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class PlayUpdatesModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("NhipViPlayUpdates")

    AsyncFunction("check") { promise: Promise ->
      val context = requireNotNull(appContext.reactContext)
      AppUpdateManagerFactory.create(context).appUpdateInfo.addOnCompleteListener { task ->
        if (!task.isSuccessful) {
          promise.reject("PLAY_UNAVAILABLE", "Không thể kết nối Google Play", task.exception)
        } else {
          val info = task.result
          when (info.updateAvailability()) {
            UpdateAvailability.UPDATE_AVAILABLE -> promise.resolve(info.availableVersionCode())
            UpdateAvailability.UPDATE_NOT_AVAILABLE -> promise.resolve(0)
            else -> promise.reject("PLAY_UNKNOWN", "Chưa xác định được phiên bản", null)
          }
        }
      }
    }
  }
}
