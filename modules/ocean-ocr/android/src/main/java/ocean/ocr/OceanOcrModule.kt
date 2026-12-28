package ocean.ocr

import android.net.Uri
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class OceanOcrModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("OceanOcr")

    AsyncFunction("read") { path: String, promise: Promise ->
      val uri = Uri.parse(path)
      require(uri.scheme == "file" || uri.scheme == "content")
      val context = requireNotNull(appContext.reactContext)
      val image = InputImage.fromFilePath(context, uri)
      val reader = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
      try {
        reader.process(image).addOnCompleteListener { task ->
          reader.close()
          if (task.isSuccessful) {
            promise.resolve(task.result.text)
          } else {
            promise.reject("OCR_FAILED", "Không đọc được ảnh", task.exception)
          }
        }
      } catch (error: Exception) {
        reader.close()
        throw error
      }
    }
  }
}
