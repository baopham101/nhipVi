import ExpoModulesCore
import Vision

public final class OceanOcrModule: Module {
  public func definition() -> ModuleDefinition {
    Name("OceanOcr")

    AsyncFunction("read") { (path: String) throws -> String in
      guard let url = URL(string: path), url.isFileURL else {
        throw CocoaError(.fileReadUnsupportedScheme)
      }
      let request = VNRecognizeTextRequest()
      request.recognitionLevel = .accurate
      let languages = try request.supportedRecognitionLanguages()
      request.recognitionLanguages = languages.filter { $0.hasPrefix("vi") || $0 == "en-US" }
      try VNImageRequestHandler(url: url, options: [:]).perform([request])
      return (request.results ?? []).compactMap {
        $0.topCandidates(1).first?.string
      }.joined(separator: "\n")
    }
  }
}
