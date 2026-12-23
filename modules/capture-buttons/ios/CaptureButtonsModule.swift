import AVKit
import ExpoModulesCore
import UIKit

/// Volume buttons and Bluetooth camera remotes as a shutter, through Apple's AVCaptureEventInteraction
/// (iOS 17.2+). The system only routes presses here while the app is running a capture session, and the
/// presses no longer change the volume while it is enabled. Older iOS: does nothing.
public class CaptureButtonsModule: Module {
  private var interaction: AnyObject?

  public func definition() -> ModuleDefinition {
    Name("CaptureButtons")
    Events("onPress")

    Function("isSupported") { () -> Bool in
      if #available(iOS 17.2, *) { return true }
      return false
    }

    AsyncFunction("enable") {
      self.attach()
    }.runOnQueue(.main)

    AsyncFunction("disable") {
      self.detach()
    }.runOnQueue(.main)

    OnDestroy {
      DispatchQueue.main.async { self.detach() }
    }
  }

  private func attach() {
    guard #available(iOS 17.2, *), interaction == nil, let view = Self.hostView() else { return }
    let i = AVCaptureEventInteraction { [weak self] event in
      // One press per release; a held button is still one press.
      if event.phase == .ended { self?.sendEvent("onPress", [:]) }
    }
    view.addInteraction(i)
    interaction = i
  }

  private func detach() {
    guard #available(iOS 17.2, *), let i = interaction as? AVCaptureEventInteraction else { return }
    i.view?.removeInteraction(i)
    interaction = nil
  }

  private static func hostView() -> UIView? {
    let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
    let window = scenes.flatMap { $0.windows }.first { $0.isKeyWindow } ?? scenes.first?.windows.first
    return window?.rootViewController?.view
  }
}
