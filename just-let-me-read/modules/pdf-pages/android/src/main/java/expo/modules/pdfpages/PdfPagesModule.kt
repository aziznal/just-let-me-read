package expo.modules.pdfpages

import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.pdf.PdfRenderer
import android.net.Uri
import android.os.ParcelFileDescriptor
import android.os.SystemClock
import android.util.Log
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

private const val TAG = "PdfPages"

// Content-bounds scan settings.
private const val BOUNDS_WIDTH_PX = 300
// A pixel is ink when any color channel is darker than this (0 = black, 255 = white).
// Catches light gray text and colored figures, and ignores near-white paper tints.
private const val INK_THRESHOLD = 200
private const val MIN_INK_PIXELS = 2

// Page cache limits. Above CACHE_MAX_BYTES, the least recently used pages are deleted until the
// cache is under CACHE_TRIM_TO_BYTES. The gap means a trim runs now and then, not after every render.
private const val CACHE_MAX_BYTES = 200L * 1024 * 1024
private const val CACHE_TRIM_TO_BYTES = 150L * 1024 * 1024

class PdfPagesModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("PdfPages")

    AsyncFunction("getPageCount") { fileUri: String ->
      openRenderer(fileUri).use { renderer -> renderer.pageCount }
    }

    // Every page's size in PDF points (1/72 inch), in page order. Lets the caller lay out
    // all pages before rendering any. Opens the PDF once instead of once per page.
    AsyncFunction("getPageSizes") { fileUri: String ->
      openRenderer(fileUri).use { renderer ->
        (0 until renderer.pageCount).map { pageIndex ->
          renderer.openPage(pageIndex).use { page ->
            mapOf("width" to page.width, "height" to page.height)
          }
        }
      }
    }

    // Draws one page at widthPx pixels wide (height follows the page's aspect ratio),
    // saves the drawing as a PNG in the cache folder, and returns the PNG's file:// URI.
    // A page already rendered at the same width comes straight from the cache.
    AsyncFunction("renderPage") { fileUri: String, pageIndex: Int, widthPx: Int ->
      require(widthPx > 0) { "widthPx must be positive, got $widthPx" }

      val output = cachedPageFile(fileUri, pageIndex, widthPx)
      // One render at a time. A page bitmap at tablet width is ~30 MB, and the list asks for
      // several pages at once while scrolling. Parallel renders would risk running out of memory.
      synchronized(renderLock) {
        if (output.exists()) {
          // Marks the page as recently used, so a trim deletes it last.
          output.setLastModified(System.currentTimeMillis())
        } else {
          renderPageToFile(fileUri, pageIndex, widthPx, output)
          trimCache()
        }
      }
      Uri.fromFile(output).toString()
    }

    // The box around everything printed on a page (text, images, page numbers), as fractions
    // of the page's width and height (0 to 1). Returns null for a blank page.
    AsyncFunction("getContentBounds") { fileUri: String, pageIndex: Int ->
      openRenderer(fileUri).use { renderer ->
        openPage(renderer, pageIndex).use { page -> findContentBounds(page) }
      }
    }
  }

  private val renderLock = Any()

  // Draws the page small and scans for ink. A small bitmap is fast to scan (300 x ~450 pixels)
  // and still precise to about 0.3% of the page width, well under one character.
  private fun findContentBounds(page: PdfRenderer.Page): Map<String, Double>? {
    val widthPx = BOUNDS_WIDTH_PX
    val heightPx = Math.round(widthPx.toDouble() * page.height / page.width).toInt()
    val bitmap = Bitmap.createBitmap(widthPx, heightPx, Bitmap.Config.ARGB_8888)
    val pixels = IntArray(widthPx * heightPx)
    try {
      bitmap.eraseColor(Color.WHITE)
      page.render(bitmap, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
      bitmap.getPixels(pixels, 0, widthPx, 0, 0, widthPx, heightPx)
    } finally {
      bitmap.recycle()
    }

    // Count ink pixels per column and per row.
    val inkPerColumn = IntArray(widthPx)
    val inkPerRow = IntArray(heightPx)
    for (y in 0 until heightPx) {
      for (x in 0 until widthPx) {
        val pixel = pixels[y * widthPx + x]
        if (minOf(Color.red(pixel), Color.green(pixel), Color.blue(pixel)) < INK_THRESHOLD) {
          inkPerColumn[x]++
          inkPerRow[y]++
        }
      }
    }

    // A column or row needs a few ink pixels to count. One stray speck of scan noise
    // near the edge would otherwise stretch the box to the edge.
    val left = inkPerColumn.indexOfFirst { it >= MIN_INK_PIXELS }
    if (left == -1) return null
    val right = inkPerColumn.indexOfLast { it >= MIN_INK_PIXELS } + 1
    val top = inkPerRow.indexOfFirst { it >= MIN_INK_PIXELS }
    val bottom = inkPerRow.indexOfLast { it >= MIN_INK_PIXELS } + 1
    return mapOf(
      "left" to left.toDouble() / widthPx,
      "top" to top.toDouble() / heightPx,
      "right" to right.toDouble() / widthPx,
      "bottom" to bottom.toDouble() / heightPx,
    )
  }

  private fun renderPageToFile(fileUri: String, pageIndex: Int, widthPx: Int, output: File) {
    val startedAt = SystemClock.elapsedRealtime()
    openRenderer(fileUri).use { renderer ->
      openPage(renderer, pageIndex).use { page ->
        val heightPx = Math.round(widthPx.toDouble() * page.height / page.width).toInt()
        val bitmap = Bitmap.createBitmap(widthPx, heightPx, Bitmap.Config.ARGB_8888)
        try {
          // PdfRenderer leaves unpainted areas transparent. Most PDFs assume a white page.
          bitmap.eraseColor(Color.WHITE)
          page.render(bitmap, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
          val renderedAt = SystemClock.elapsedRealtime()
          // Write to a temp file, then rename, so a crash mid-write never leaves a broken PNG in the cache.
          val partial = File(output.path + ".partial")
          partial.outputStream().use { stream -> bitmap.compress(Bitmap.CompressFormat.PNG, 100, stream) }
          partial.renameTo(output)
          // Read with: adb logcat -s PdfPages
          Log.d(TAG, "page $pageIndex at ${widthPx}px: render ${renderedAt - startedAt} ms, png ${SystemClock.elapsedRealtime() - renderedAt} ms")
        } finally {
          bitmap.recycle()
        }
      }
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

  // Deletes the least recently used files once the cache passes CACHE_MAX_BYTES. Runs inside
  // renderLock, so no PNG is mid-write. Any .partial file is a leftover from a crash.
  private fun trimCache() {
    val files = cacheRoot().walk().filter { it.isFile }.toList()
    var totalBytes = files.sumOf { it.length() }
    if (totalBytes <= CACHE_MAX_BYTES) return
    var deleted = 0
    for (file in files.sortedBy { it.lastModified() }) {
      if (totalBytes <= CACHE_TRIM_TO_BYTES) break
      val bytes = file.length()
      if (file.delete()) {
        totalBytes -= bytes
        deleted++
      }
    }
    Log.d(TAG, "cache trim: deleted $deleted files, ${totalBytes / 1024 / 1024} MB left")
  }

  private fun cacheRoot() = File(appContext.cacheDirectory, "pdf-pages")

  // A renderer allows only one open page at a time. The caller must close the returned page.
  private fun openPage(renderer: PdfRenderer, pageIndex: Int): PdfRenderer.Page {
    require(pageIndex in 0 until renderer.pageCount) {
      "pageIndex $pageIndex is out of range (0 to ${renderer.pageCount - 1})"
    }
    return renderer.openPage(pageIndex)
  }

  // One folder per PDF, keyed by the PDF's path. Spike-grade: a changed PDF at the same path keeps stale pages.
  private fun cachedPageFile(fileUri: String, pageIndex: Int, widthPx: Int): File {
    val pdfKey = Integer.toHexString(fileUri.hashCode())
    val dir = File(cacheRoot(), pdfKey)
    dir.mkdirs()
    return File(dir, "page-$pageIndex-w$widthPx.png")
  }
}
