package expo.modules.clipjoiner

import android.graphics.Bitmap
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.util.Base64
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
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import java.io.ByteArrayOutputStream
import java.io.File
import kotlin.math.roundToLong
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class ClipInput : Record {
  @Field val uri: String = ""
  @Field val start: Double? = null
  @Field val end: Double? = null
}

/** Joins recorded scene clips end to end into one video file with Media3 Transformer. */
class ClipJoinerModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ClipJoiner")

    AsyncFunction("join") { inputs: List<ClipInput>, output: String, promise: Promise ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      val outPath = toPath(output)
      File(outPath).delete()

      // Transformer must be created, started and listened to on one thread with a Looper.
      Handler(Looper.getMainLooper()).post {
        try {
          val items = inputs.map { EditedMediaItem.Builder(mediaItem(it)).build() }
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

    // Small pictures for the filmstrip, as data URIs so there are no files to clean up. "" where one fails.
    AsyncFunction("frames") Coroutine { uri: String, times: List<Double>, height: Double ->
      withContext(Dispatchers.IO) {
        val retriever = MediaMetadataRetriever()
        try {
          retriever.setDataSource(toPath(uri))
          times.map { frame(retriever, it, height.toInt()) }
        } finally {
          retriever.release()
        }
      }
    }
  }

  private fun frame(retriever: MediaMetadataRetriever, seconds: Double, height: Int): String {
    val us = (seconds * 1_000_000).toLong()
    val image = try {
      retriever.getScaledFrameAtTime(us, MediaMetadataRetriever.OPTION_CLOSEST, height * 2, height)
    } catch (e: Exception) {
      Log.w("ClipJoiner", "No picture at $seconds s", e)
      null
    } ?: return ""
    val jpeg = ByteArrayOutputStream()
    image.compress(Bitmap.CompressFormat.JPEG, 70, jpeg)
    image.recycle()
    return "data:image/jpeg;base64," + Base64.encodeToString(jpeg.toByteArray(), Base64.NO_WRAP)
  }

  /** The clip, cut to its part. Media3 re-encodes a cut that is not on a key frame, so it is exact. */
  private fun mediaItem(clip: ClipInput): MediaItem {
    val part = MediaItem.ClippingConfiguration.Builder()
    clip.start?.let { part.setStartPositionMs((it * 1000).roundToLong()) }
    clip.end?.let { part.setEndPositionMs((it * 1000).roundToLong()) }
    return MediaItem.Builder().setUri(toUri(clip.uri)).setClippingConfiguration(part.build()).build()
  }

  private fun toPath(path: String): String =
    if (path.startsWith("file://")) Uri.parse(path).path ?: path else path

  private fun toUri(path: String): Uri =
    if (path.contains("://")) Uri.parse(path) else Uri.fromFile(File(path))
}
