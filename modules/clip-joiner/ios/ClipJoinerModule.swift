import AVFoundation
import ExpoModulesCore

/// Joins recorded scene clips end to end into one video file.
/// Uses passthrough export, so frames are copied, not re-encoded: fast and lossless,
/// as long as every clip shares the same codec, size and orientation (one session does).
public class ClipJoinerModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ClipJoiner")

    AsyncFunction("join") { (inputs: [String], output: String, promise: Promise) in
      do {
        let composition = AVMutableComposition()
        guard
          let videoTrack = composition.addMutableTrack(
            withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid)
        else {
          throw JoinError.cannotCreateTrack
        }
        let audioTrack = composition.addMutableTrack(
          withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid)

        var cursor = CMTime.zero
        var transformSet = false
        for input in inputs {
          let asset = AVURLAsset(url: ClipJoinerModule.fileURL(input))
          let range = CMTimeRange(start: .zero, duration: asset.duration)
          guard let sourceVideo = asset.tracks(withMediaType: .video).first else {
            throw JoinError.noVideo(input)
          }
          try videoTrack.insertTimeRange(range, of: sourceVideo, at: cursor)
          if !transformSet {
            videoTrack.preferredTransform = sourceVideo.preferredTransform
            transformSet = true
          }
          if let sourceAudio = asset.tracks(withMediaType: .audio).first {
            try audioTrack?.insertTimeRange(range, of: sourceAudio, at: cursor)
          }
          cursor = CMTimeAdd(cursor, range.duration)
        }

        let outURL = ClipJoinerModule.fileURL(output)
        try? FileManager.default.removeItem(at: outURL)
        guard
          let export = AVAssetExportSession(
            asset: composition, presetName: AVAssetExportPresetPassthrough)
        else {
          throw JoinError.cannotExport
        }
        export.outputURL = outURL
        export.outputFileType = outURL.pathExtension.lowercased() == "mov" ? .mov : .mp4
        export.exportAsynchronously {
          if export.status == .completed {
            promise.resolve(outURL.absoluteString)
          } else {
            promise.reject(
              "ERR_JOIN_EXPORT", export.error?.localizedDescription ?? "Export failed")
          }
        }
      } catch {
        promise.reject("ERR_JOIN", error.localizedDescription)
      }
    }
  }

  static func fileURL(_ path: String) -> URL {
    if path.hasPrefix("file://"), let url = URL(string: path) { return url }
    return URL(fileURLWithPath: path)
  }

  enum JoinError: LocalizedError {
    case cannotCreateTrack
    case cannotExport
    case noVideo(String)

    var errorDescription: String? {
      switch self {
      case .cannotCreateTrack: return "Could not create the video track"
      case .cannotExport: return "Could not start the export"
      case .noVideo(let path): return "No video in \(path)"
      }
    }
  }
}
