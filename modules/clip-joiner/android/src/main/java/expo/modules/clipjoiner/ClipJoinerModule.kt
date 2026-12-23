package expo.modules.clipjoiner

import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.util.Log
import androidx.media3.common.MediaItem
import androidx.media3.common.MimeTypes
import androidx.media3.transformer.Composition
import androidx.media3.transformer.EditedMediaItem
import androidx.media3.transformer.EditedMediaItemSequence
import androidx.media3.transformer.ExportException
import androidx.media3.transformer.ExportResult
import androidx.media3.transformer.Transformer
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

/** Joins recorded scene clips end to end into one video file with Media3 Transformer. */
class ClipJoinerModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ClipJoiner")

    AsyncFunction("join") { inputs: List<String>, output: String, promise: Promise ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      val outPath = toPath(output)
      File(outPath).delete()

      // Transformer must be created, started and listened to on one thread with a Looper.
      Handler(Looper.getMainLooper()).post {
        try {
          val items = inputs.map { EditedMediaItem.Builder(MediaItem.fromUri(toUri(it))).build() }
          val sequence = EditedMediaItemSequence.withAudioAndVideoFrom(items)
          val composition = Composition.Builder(sequence).build()
          val transformer = Transformer.Builder(context)
            // Pin AAC for the joined audio. Some devices (the emulator) record AMR-NB, whose
            // encoder writes 500 ms chunks; that can stall Media3's audio/video interleaving at the
            // first clip boundary until its watchdog fails the export with "Muxer error".
            .setAudioMimeType(MimeTypes.AUDIO_AAC)
            .addListener(object : Transformer.Listener {
              override fun onCompleted(composition: Composition, exportResult: ExportResult) {
                promise.resolve(Uri.fromFile(File(outPath)).toString())
              }

              override fun onError(
                composition: Composition,
                exportResult: ExportResult,
                exportException: ExportException,
              ) {
                // The message alone ("Muxer error") hides the cause; the code and chain go to logcat.
                Log.e("ClipJoiner", "Export failed: ${exportException.errorCodeName}", exportException)
                promise.reject("ERR_JOIN_EXPORT", exportException.message ?: "Export failed", exportException)
              }
            })
            .build()
          transformer.start(composition, outPath)
        } catch (e: Exception) {
          promise.reject("ERR_JOIN", e.message ?: "Join failed", e)
        }
      }
    }
  }

  private fun toPath(path: String): String =
    if (path.startsWith("file://")) Uri.parse(path).path ?: path else path

  private fun toUri(path: String): Uri =
    if (path.contains("://")) Uri.parse(path) else Uri.fromFile(File(path))
}
