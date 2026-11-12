package expo.modules.pdfpages

import android.graphics.pdf.PdfRenderer
import android.net.Uri
import android.os.ParcelFileDescriptor
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

class PdfPagesModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("PdfPages")

    AsyncFunction("getPageCount") { fileUri: String ->
      openRenderer(fileUri).use { renderer -> renderer.pageCount }
    }
  }

  // Accepts a file:// URI (what expo-asset and expo-file-system return) or a plain path.
  // The caller must close the returned renderer. Closing the renderer also closes the file descriptor.
  private fun openRenderer(fileUri: String): PdfRenderer {
    val path = Uri.parse(fileUri).path ?: throw IllegalArgumentException("Not a file URI: $fileUri")
    val fd = ParcelFileDescriptor.open(File(path), ParcelFileDescriptor.MODE_READ_ONLY)
    try {
      return PdfRenderer(fd)
    } catch (e: Exception) {
      // The renderer only takes ownership of fd once the constructor succeeds.
      fd.close()
      throw e
    }
  }
}
