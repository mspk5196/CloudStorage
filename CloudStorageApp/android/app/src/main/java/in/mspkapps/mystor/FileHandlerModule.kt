package `in`.mspkapps.mystor

import android.app.Activity
import android.app.DownloadManager
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Environment
import android.webkit.MimeTypeMap
import androidx.core.content.FileProvider
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL

class FileHandlerModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "FileHandler"

    private fun getMimeType(fileName: String, fallbackMime: String?): String {
        if (!fallbackMime.isNullOrBlank() && fallbackMime != "application/octet-stream" && fallbackMime != "*/*") {
            return fallbackMime
        }
        val extension = MimeTypeMap.getFileExtensionFromUrl(fileName)
            ?: fileName.substringAfterLast('.', "")
        if (extension.isNotEmpty()) {
            val type = MimeTypeMap.getSingleton().getMimeTypeFromExtension(extension.lowercase())
            if (!type.isNullOrBlank()) return type
        }
        return "*/*"
    }

    /**
     * Download a file using Android's native system DownloadManager.
     * Runs completely in-app, displays system download progress, and saves directly to Downloads.
     */
    @ReactMethod
    fun downloadFile(url: String, fileName: String, mimeType: String?, promise: Promise) {
        try {
            val resolvedMime = getMimeType(fileName, mimeType)
            val request = DownloadManager.Request(Uri.parse(url)).apply {
                setTitle(fileName)
                setDescription("Downloading $fileName")
                setMimeType(resolvedMime)
                setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fileName)
            }

            val dm = reactApplicationContext.getSystemService(Context.DOWNLOAD_SERVICE) as? DownloadManager
            if (dm == null) {
                promise.reject("ERR_DM_UNAVAILABLE", "DownloadManager service not available on device")
                return
            }

            val downloadId = dm.enqueue(request)
            promise.resolve(downloadId.toString())
        } catch (e: Exception) {
            promise.reject("ERR_DOWNLOAD", e.message, e)
        }
    }

    /**
     * Cancel an active download in Android DownloadManager.
     */
    @ReactMethod
    fun cancelDownload(downloadId: String, promise: Promise) {
        try {
            val dm = reactApplicationContext.getSystemService(Context.DOWNLOAD_SERVICE) as? DownloadManager
            if (dm == null) {
                promise.reject("ERR_DM_UNAVAILABLE", "DownloadManager service not available on device")
                return
            }
            val id = downloadId.toLongOrNull()
            if (id != null) {
                val removed = dm.remove(id)
                promise.resolve(removed > 0)
            } else {
                promise.reject("ERR_INVALID_ID", "Invalid download ID: $downloadId")
            }
        } catch (e: Exception) {
            promise.reject("ERR_CANCEL", e.message, e)
        }
    }

    /**
     * Download file to app cache and open using Android's native app selection chooser (Open with...).
     */
    @ReactMethod
    fun openFileWithDefaultApp(url: String, fileName: String, mimeType: String?, promise: Promise) {
        Thread {
            try {
                val context = reactApplicationContext
                val safeFileName = fileName.replace(Regex("[^a-zA-Z0-9._-]"), "_")
                val cacheDir = File(context.cacheDir, "opened_files").apply { mkdirs() }
                val targetFile = File(cacheDir, safeFileName)

                // Download to temporary cache file
                val conn = URL(url).openConnection() as HttpURLConnection
                conn.connectTimeout = 15000
                conn.readTimeout = 30000
                conn.instanceFollowRedirects = true
                conn.connect()

                if (conn.responseCode in 200..299) {
                    conn.inputStream.use { input ->
                        FileOutputStream(targetFile).use { output ->
                            input.copyTo(output)
                        }
                    }
                } else {
                    promise.reject("ERR_HTTP", "Server returned HTTP ${conn.responseCode}")
                    return@Thread
                }

                // Generate secure content:// URI via FileProvider
                val contentUri = FileProvider.getUriForFile(
                    context,
                    "${context.packageName}.fileprovider",
                    targetFile
                )

                val resolvedMime = getMimeType(fileName, mimeType)

                val intent = Intent(Intent.ACTION_VIEW).apply {
                    setDataAndType(contentUri, resolvedMime)
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }

                val chooser = Intent.createChooser(intent, "Open with").apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }

                val activity = reactApplicationContext.currentActivity
                if (activity != null) {
                    activity.startActivity(chooser)
                } else {
                    reactApplicationContext.startActivity(chooser)
                }

                promise.resolve(true)
            } catch (e: ActivityNotFoundException) {
                promise.reject("ERR_NO_APP", "No app found on device to open this file type. Please install a compatible viewer.", e)
            } catch (e: Exception) {
                promise.reject("ERR_OPEN", e.message ?: "Failed to open file in native viewer", e)
            }
        }.start()
    }

    /**
     * Copy text to the Android system clipboard.
     */
    @ReactMethod
    fun copyToClipboard(text: String, promise: Promise) {
        try {
            val clipboard = reactApplicationContext.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
            if (clipboard != null) {
                val clip = ClipData.newPlainText("Copied Text", text)
                clipboard.setPrimaryClip(clip)
                promise.resolve(true)
            } else {
                promise.reject("ERR_CLIPBOARD", "Clipboard service unavailable")
            }
        } catch (e: Exception) {
            promise.reject("ERR_CLIPBOARD", e.message, e)
        }
    }
}
