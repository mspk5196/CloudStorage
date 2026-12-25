package `in`.mspkapps.mystor

import android.app.Activity
import android.app.DownloadManager
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.DocumentsContract
import android.provider.MediaStore
import android.webkit.MimeTypeMap
import androidx.core.content.FileProvider
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableArray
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
     * Query current progress and status of an active DownloadManager item.
     */
    @ReactMethod
    fun getDownloadStatus(downloadId: String, promise: Promise) {
        try {
            val dm = reactApplicationContext.getSystemService(Context.DOWNLOAD_SERVICE) as? DownloadManager
            if (dm == null) {
                promise.reject("ERR_DM_UNAVAILABLE", "DownloadManager service not available on device")
                return
            }
            val id = downloadId.toLongOrNull()
            if (id == null) {
                promise.reject("ERR_INVALID_ID", "Invalid download ID: $downloadId")
                return
            }
            val query = DownloadManager.Query().setFilterById(id)
            dm.query(query)?.use { cursor ->
                if (!cursor.moveToFirst()) {
                    val missing = Arguments.createMap().apply {
                        putString("status", "NOT_FOUND")
                        putDouble("bytesDownloaded", 0.0)
                        putDouble("totalBytes", 0.0)
                    }
                    promise.resolve(missing)
                    return
                }
                val statusCol = cursor.getColumnIndex(DownloadManager.COLUMN_STATUS)
                val downloadedCol = cursor.getColumnIndex(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR)
                val totalCol = cursor.getColumnIndex(DownloadManager.COLUMN_TOTAL_SIZE_BYTES)
                val reasonCol = cursor.getColumnIndex(DownloadManager.COLUMN_REASON)

                val rawStatus = if (statusCol >= 0) cursor.getInt(statusCol) else DownloadManager.STATUS_RUNNING
                val bytesDownloaded = if (downloadedCol >= 0) cursor.getLong(downloadedCol).coerceAtLeast(0L) else 0L
                val totalBytes = if (totalCol >= 0) cursor.getLong(totalCol).coerceAtLeast(0L) else 0L
                val reason = if (reasonCol >= 0) cursor.getInt(reasonCol) else 0

                val statusLabel = when (rawStatus) {
                    DownloadManager.STATUS_PENDING -> "PENDING"
                    DownloadManager.STATUS_RUNNING -> "RUNNING"
                    DownloadManager.STATUS_PAUSED -> "PAUSED"
                    DownloadManager.STATUS_SUCCESSFUL -> "SUCCESSFUL"
                    DownloadManager.STATUS_FAILED -> "FAILED"
                    else -> "RUNNING"
                }

                val result = Arguments.createMap().apply {
                    putString("status", statusLabel)
                    putDouble("bytesDownloaded", bytesDownloaded.toDouble())
                    putDouble("totalBytes", totalBytes.toDouble())
                    putInt("reason", reason)
                }
                promise.resolve(result)
                return
            }
            val empty = Arguments.createMap().apply {
                putString("status", "NOT_FOUND")
                putDouble("bytesDownloaded", 0.0)
                putDouble("totalBytes", 0.0)
            }
            promise.resolve(empty)
        } catch (e: Exception) {
            promise.reject("ERR_STATUS", e.message, e)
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

    /**
     * Save a text file (e.g. 2FA backup codes) into the device Downloads folder.
     */
    @ReactMethod
    fun saveTextFile(fileName: String, content: String, promise: Promise) {
        try {
            val safeName = fileName.replace(Regex("[^a-zA-Z0-9._-]"), "_")
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val values = ContentValues().apply {
                    put(MediaStore.Downloads.DISPLAY_NAME, safeName)
                    put(MediaStore.Downloads.MIME_TYPE, "text/plain")
                    put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
                }
                val resolver = reactApplicationContext.contentResolver
                val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                    ?: throw Exception("Failed to create file in Downloads")
                resolver.openOutputStream(uri)?.use { out ->
                    out.write(content.toByteArray(Charsets.UTF_8))
                } ?: throw Exception("Failed to open output stream")
            } else {
                val downloadsDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
                if (!downloadsDir.exists()) downloadsDir.mkdirs()
                val targetFile = File(downloadsDir, safeName)
                targetFile.writeText(content, Charsets.UTF_8)
            }
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("ERR_SAVE_TEXT", e.message ?: "Failed to save file", e)
        }
    }

    /**
     * Recursively list all files inside an Android SAF directory tree URI.
     */
    @ReactMethod
    fun listDirectoryFiles(treeUriStr: String, promise: Promise) {
        Thread {
            try {
                val resolver = reactApplicationContext.contentResolver
                val treeUri = Uri.parse(treeUriStr)
                val rootDocId = DocumentsContract.getTreeDocumentId(treeUri)
                val rootDocUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, rootDocId)

                var rootName = "Folder"
                resolver.query(
                    rootDocUri,
                    arrayOf(DocumentsContract.Document.COLUMN_DISPLAY_NAME),
                    null,
                    null,
                    null
                )?.use { cursor ->
                    if (cursor.moveToFirst()) {
                        rootName = cursor.getString(0) ?: "Folder"
                    }
                }

                val filesArray = Arguments.createArray()
                walkDocumentTree(resolver, treeUri, rootDocId, rootName, filesArray)

                val result = Arguments.createMap().apply {
                    putString("rootName", rootName)
                    putArray("files", filesArray)
                }
                promise.resolve(result)
            } catch (e: Exception) {
                promise.reject("ERR_LIST_DIR", e.message ?: "Failed to read directory", e)
            }
        }.start()
    }

    private fun walkDocumentTree(
        resolver: android.content.ContentResolver,
        treeUri: Uri,
        parentDocId: String,
        currentRelPath: String,
        outFiles: WritableArray
    ) {
        val childrenUri = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, parentDocId)
        val projection = arrayOf(
            DocumentsContract.Document.COLUMN_DOCUMENT_ID,
            DocumentsContract.Document.COLUMN_DISPLAY_NAME,
            DocumentsContract.Document.COLUMN_MIME_TYPE,
            DocumentsContract.Document.COLUMN_SIZE
        )

        resolver.query(childrenUri, projection, null, null, null)?.use { cursor ->
            val idIdx = cursor.getColumnIndex(DocumentsContract.Document.COLUMN_DOCUMENT_ID)
            val nameIdx = cursor.getColumnIndex(DocumentsContract.Document.COLUMN_DISPLAY_NAME)
            val mimeIdx = cursor.getColumnIndex(DocumentsContract.Document.COLUMN_MIME_TYPE)
            val sizeIdx = cursor.getColumnIndex(DocumentsContract.Document.COLUMN_SIZE)

            while (cursor.moveToNext()) {
                val docId = cursor.getString(idIdx) ?: continue
                val name = cursor.getString(nameIdx) ?: "file"
                val mime = cursor.getString(mimeIdx) ?: "application/octet-stream"
                val size = if (!cursor.isNull(sizeIdx)) cursor.getLong(sizeIdx) else 0L
                val relPath = "$currentRelPath/$name"

                if (mime == DocumentsContract.Document.MIME_TYPE_DIR) {
                    walkDocumentTree(resolver, treeUri, docId, relPath, outFiles)
                } else {
                    val fileUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, docId)
                    val map = Arguments.createMap().apply {
                        putString("uri", fileUri.toString())
                        putString("name", name)
                        putString("type", mime)
                        putDouble("size", size.toDouble())
                        putString("relativePath", relPath)
                    }
                    outFiles.pushMap(map)
                }
            }
        }
    }

    /**
     * Return the actual installed Android app versionName and versionCode from PackageManager.
     */
    @ReactMethod
    fun getAppVersion(promise: Promise) {
        try {
            val pm = reactApplicationContext.packageManager
            val pkgInfo = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                pm.getPackageInfo(
                    reactApplicationContext.packageName,
                    android.content.pm.PackageManager.PackageInfoFlags.of(0)
                )
            } else {
                @Suppress("DEPRECATION")
                pm.getPackageInfo(reactApplicationContext.packageName, 0)
            }
            val code = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                pkgInfo.longVersionCode
            } else {
                @Suppress("DEPRECATION")
                pkgInfo.versionCode.toLong()
            }
            val result = Arguments.createMap().apply {
                putString("versionName", pkgInfo.versionName ?: "1.0.0")
                putDouble("versionCode", code.toDouble())
            }
            promise.resolve(result)
        } catch (e: Exception) {
            promise.reject("ERR_VERSION", e.message, e)
        }
    }
}
