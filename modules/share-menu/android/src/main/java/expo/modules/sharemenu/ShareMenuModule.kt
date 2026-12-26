package expo.modules.sharemenu

import android.content.ClipData
import android.content.Intent
import android.net.Uri
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Android's own share menu with videos from the gallery. React Native's Share can't send files on Android. */
class ShareMenuModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ShareMenu")

    AsyncFunction("open") { uris: List<Uri> ->
      require(uris.isNotEmpty()) { "There is no video to send." }
      val send = Intent(if (uris.size == 1) Intent.ACTION_SEND else Intent.ACTION_SEND_MULTIPLE).apply {
        type = "video/mp4"
        if (uris.size == 1) putExtra(Intent.EXTRA_STREAM, uris[0])
        else putParcelableArrayListExtra(Intent.EXTRA_STREAM, ArrayList(uris))
        // The clip data carries the permission to read each video to the app the user picks.
        clipData = ClipData.newRawUri(null, uris[0]).apply { uris.drop(1).forEach { addItem(ClipData.Item(it)) } }
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      }
      appContext.throwingActivity.startActivity(Intent.createChooser(send, null))
    }.runOnQueue(Queues.MAIN)
  }
}
