import ExpoModulesCore
import UIKit

/// The phone's own share menu (UIActivityViewController) with video files. React Native's Share takes one file only.
public class ShareMenuModule: Module {
  private weak var menu: UIActivityViewController?

  public func definition() -> ModuleDefinition {
    Name("ShareMenu")

    AsyncFunction("open") { (uris: [URL], promise: Promise) in
      guard let top = self.appContext?.utilities?.currentViewController() else {
        return promise.reject("ERR_SHARE", "There is no screen to open the share menu on.")
      }
      // A second tap while the menu is already up.
      if top is UIActivityViewController { return promise.resolve() }
      let menu = UIActivityViewController(activityItems: uris, applicationActivities: nil)
      // An iPad shows the menu as a bubble and needs to know where.
      menu.popoverPresentationController?.sourceView = top.view
      menu.popoverPresentationController?.sourceRect = CGRect(x: top.view.bounds.midX, y: top.view.bounds.maxY, width: 0, height: 0)
      self.menu = menu
      top.present(menu, animated: true) { promise.resolve() }
    }.runOnQueue(.main)

    // Still true while the menu slides away.
    AsyncFunction("isOpen") { self.menu?.presentingViewController != nil }.runOnQueue(.main)
  }
}
