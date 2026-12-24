import AVFoundation
import ExpoModulesCore
import UIKit

struct ClipInput: Record {
  @Field var uri: String = ""
  @Field var start: Double?
  @Field var end: Double?
}

/// Expo bridge for ClipJoin (the join logic lives in ClipJoin.swift so it can be tested on a Mac).
public class ClipJoinerModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ClipJoiner")

    AsyncFunction("join") { (inputs: [ClipInput], output: String, promise: Promise) in
      let clips = inputs.map { ClipJoin.Input(path: $0.uri, start: $0.start, end: $0.end) }
      ClipJoin.join(inputs: clips, output: output) { result in
        switch result {
        case .success(let uri): promise.resolve(uri)
        case .failure(let error): promise.reject("ERR_JOIN", error.localizedDescription)
        }
      }
    }

    // Small pictures for the filmstrip, as data URIs so there are no files to clean up. "" where one fails.
    AsyncFunction("frames") { (uri: String, times: [Double], height: Double) -> [String] in
      let generator = AVAssetImageGenerator(asset: AVURLAsset(url: ClipJoin.fileURL(uri)))
      generator.appliesPreferredTrackTransform = true
      generator.maximumSize = CGSize(width: height * 2, height: height)
      let slack = CMTime(seconds: 0.1, preferredTimescale: 600)
      generator.requestedTimeToleranceBefore = slack
      generator.requestedTimeToleranceAfter = slack
      return times.map { time in
        let at = CMTime(seconds: time, preferredTimescale: 600)
        guard let image = try? generator.copyCGImage(at: at, actualTime: nil),
          let jpeg = UIImage(cgImage: image).jpegData(compressionQuality: 0.7)
        else { return "" }
        return "data:image/jpeg;base64,\(jpeg.base64EncodedString())"
      }
    }
  }
}
