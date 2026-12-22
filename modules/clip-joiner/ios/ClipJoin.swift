import AVFoundation

/// Joins recorded scene clips end to end into one video file.
///
/// iPhone clips store their rotation as a tag (preferredTransform) instead of rotating pixels, and
/// scenes can differ (portrait vs landscape, front vs back camera, 1080p vs 4K). When every clip
/// matches, frames are copied as-is (passthrough: fast, lossless). When they differ, each clip is
/// rotated with its own tag and fitted into the first clip's frame, which needs a re-encode.
public enum ClipJoin {
  public static func join(inputs: [String], output: String, completion: @escaping (Result<String, Error>) -> Void) {
    do {
      let clips = try inputs.map { try Clip(path: $0) }
      guard let first = clips.first else { throw JoinError.noInputs }

      let composition = AVMutableComposition()
      guard
        let videoTrack = composition.addMutableTrack(
          withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid)
      else { throw JoinError.cannotCreateTrack }
      let anyAudio = clips.contains { $0.audio != nil }
      let audioTrack =
        anyAudio
        ? composition.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid)
        : nil

      var starts: [CMTime] = []
      var cursor = CMTime.zero
      for clip in clips {
        let range = CMTimeRange(start: .zero, duration: clip.duration)
        try videoTrack.insertTimeRange(range, of: clip.video, at: cursor)
        if let audio = clip.audio {
          try audioTrack?.insertTimeRange(range, of: audio, at: cursor)
        }
        starts.append(cursor)
        cursor = CMTimeAdd(cursor, clip.duration)
      }

      let uniform = clips.allSatisfy {
        $0.transform == first.transform && $0.naturalSize == first.naturalSize
      }
      let preset: String
      var videoComposition: AVMutableVideoComposition?
      if uniform {
        videoTrack.preferredTransform = first.transform
        preset = AVAssetExportPresetPassthrough
      } else {
        let render = first.orientedSize
        let layer = AVMutableVideoCompositionLayerInstruction(assetTrack: videoTrack)
        for (clip, start) in zip(clips, starts) {
          layer.setTransform(clip.fit(into: render), at: start)
        }
        let instruction = AVMutableVideoCompositionInstruction()
        instruction.timeRange = CMTimeRange(start: .zero, duration: cursor)
        instruction.layerInstructions = [layer]
        let vc = AVMutableVideoComposition()
        vc.renderSize = render
        let fps = max(30, Int32((clips.map { $0.video.nominalFrameRate }.max() ?? 30).rounded()))
        vc.frameDuration = CMTime(value: 1, timescale: fps)
        vc.instructions = [instruction]
        videoComposition = vc
        preset = AVAssetExportPresetHighestQuality
      }

      let outURL = ClipJoin.fileURL(output)
      try? FileManager.default.removeItem(at: outURL)
      guard let export = AVAssetExportSession(asset: composition, presetName: preset) else {
        throw JoinError.cannotExport
      }
      export.outputURL = outURL
      export.outputFileType = outURL.pathExtension.lowercased() == "mov" ? .mov : .mp4
      export.videoComposition = videoComposition
      export.exportAsynchronously {
        withExtendedLifetime(clips) {}  // keep source assets alive until the export is done
        if export.status == .completed {
          completion(.success(outURL.absoluteString))
        } else {
          completion(.failure(export.error ?? JoinError.exportFailed))
        }
      }
    } catch {
      completion(.failure(error))
    }
  }

  static func fileURL(_ path: String) -> URL {
    if path.hasPrefix("file://"), let url = URL(string: path) { return url }
    return URL(fileURLWithPath: path)
  }

  struct Clip {
    /// Held for the whole join: a track does not keep its asset alive, and export reads from it.
    let asset: AVURLAsset
    let duration: CMTime
    let video: AVAssetTrack
    let audio: AVAssetTrack?
    let transform: CGAffineTransform
    let naturalSize: CGSize

    init(path: String) throws {
      let asset = AVURLAsset(url: ClipJoin.fileURL(path))
      guard let video = asset.tracks(withMediaType: .video).first else { throw JoinError.noVideo(path) }
      self.asset = asset
      self.duration = asset.duration
      self.video = video
      self.audio = asset.tracks(withMediaType: .audio).first
      self.transform = video.preferredTransform
      self.naturalSize = video.naturalSize
    }

    /// Size of the picture as it is meant to be seen (after its rotation tag).
    var orientedSize: CGSize {
      let r = CGRect(origin: .zero, size: naturalSize).applying(transform)
      return CGSize(width: abs(r.width), height: abs(r.height))
    }

    /// Rotates by this clip's own tag, then scales and centres it inside `render`.
    func fit(into render: CGSize) -> CGAffineTransform {
      let rotated = CGRect(origin: .zero, size: naturalSize).applying(transform)
      let size = orientedSize
      let scale = min(render.width / size.width, render.height / size.height)
      return transform
        .concatenating(CGAffineTransform(translationX: -rotated.minX, y: -rotated.minY))
        .concatenating(CGAffineTransform(scaleX: scale, y: scale))
        .concatenating(
          CGAffineTransform(
            translationX: (render.width - size.width * scale) / 2,
            y: (render.height - size.height * scale) / 2))
    }
  }

  enum JoinError: LocalizedError {
    case noInputs
    case exportFailed
    case cannotCreateTrack
    case cannotExport
    case noVideo(String)

    var errorDescription: String? {
      switch self {
      case .noInputs: return "No clips to join"
      case .exportFailed: return "Export failed"
      case .cannotCreateTrack: return "Could not create the video track"
      case .cannotExport: return "Could not start the export"
      case .noVideo(let path): return "No video in \(path)"
      }
    }
  }
}
