package io.github.bucatinimickey.biblioteca

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.view.WindowInsets
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.WebViewAssetLoader
import java.util.Locale

/**
 * The Library in a WebView: the same files as the web app, served from inside the app at a fixed https address
 * (so its storage and its key stay put between updates). The page tells the widgets what to show through
 * BibliotecaAndroid.glances; a widget opens the app at its book. Rosetta speaks through the phone's own voices
 * (BibliotecaAndroid.say) and may ask for the microphone. Grimoire, an app of its own on the web, opens in here too,
 * and its way back to the Library's web address comes to the shelf in here.
 */
class MainActivity : Activity() {
    private lateinit var web: WebView
    private val host = "appassets.androidplatform.net"
    private val home = "https://$host/www/index.html"
    private val site = "bucatini-mickey.github.io"
    private var tts: TextToSpeech? = null
    @Volatile private var tongues = ""
    /** The page's wish for the microphone, while the phone asks its owner. */
    private var wish: PermissionRequest? = null

    override fun onCreate(saved: Bundle?) {
        super.onCreate(saved)
        window.decorView.setBackgroundColor(Color.parseColor("#17100a"))
        val assets = WebViewAssetLoader.Builder().setDomain(host).addPathHandler("/", WebViewAssetLoader.AssetsPathHandler(this)).build()
        web = WebView(this)
        web.setBackgroundColor(Color.parseColor("#17100a"))
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.addJavascriptInterface(Bridge(), "BibliotecaAndroid")
        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                assets.shouldInterceptRequest(request.url)
            // anything not the Library itself (a film on Letterboxd) opens in the browser
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                if (request.url.host == host) return false
                if (request.isForMainFrame && request.url.scheme == "https" && request.url.host == site) {
                    val path = request.url.path ?: ""
                    if (path.startsWith("/grimoire/")) return false
                    if (path == "/biblioteca/") { view.loadUrl(home); return true }
                }
                startActivity(Intent(Intent.ACTION_VIEW, request.url))
                return true
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            // only the Library's own page, and only for the microphone
            override fun onPermissionRequest(request: PermissionRequest) {
                val mic = PermissionRequest.RESOURCE_AUDIO_CAPTURE
                if (request.origin.host != host || mic !in request.resources) { request.deny(); return }
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) { request.grant(arrayOf(mic)); return }
                wish?.deny()
                wish = request
                requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), MIC)
            }
            override fun onPermissionRequestCanceled(request: PermissionRequest) { if (wish == request) wish = null }
        }
        tts = TextToSpeech(this) { status ->
            if (status == TextToSpeech.SUCCESS) {
                // (some engines throw when asked what they have)
                tongues = try { tts?.availableLanguages?.joinToString(",") { it.toLanguageTag() } ?: "" } catch (e: Exception) { "" }
                tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                    override fun onStart(id: String) = said(id, true)
                    override fun onDone(id: String) = said(id, false)
                    @Deprecated("Deprecated in Java")
                    override fun onError(id: String) = said(id, false)
                    override fun onStop(id: String, interrupted: Boolean) = said(id, false)
                })
            }
        }
        // Android 15 draws apps under the status and navigation bars: keep the Library clear of them
        if (Build.VERSION.SDK_INT >= 30) web.setOnApplyWindowInsetsListener { v, insets ->
            val bars = insets.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.ime())
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            insets
        }
        setContentView(web)
        if (saved != null) web.restoreState(saved) else web.loadUrl(home + page(intent))
    }

    /** Tell the page that a line has begun or ended. The id is the page's own, letters and digits only. */
    private fun said(id: String, started: Boolean) {
        if (!id.matches(Regex("[a-z0-9]+"))) return
        runOnUiThread { web.evaluateJavascript("window.bibliotecaSaid && bibliotecaSaid('$id', $started)", null) }
    }

    override fun onRequestPermissionsResult(code: Int, asked: Array<out String>, answers: IntArray) {
        super.onRequestPermissionsResult(code, asked, answers)
        if (code != MIC) return
        val w = wish ?: return
        wish = null
        if (answers.firstOrNull() == PackageManager.PERMISSION_GRANTED) w.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) else w.deny()
    }

    override fun onDestroy() {
        tts?.shutdown()
        tts = null
        super.onDestroy()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        val p = page(intent)
        if (p.isEmpty()) return
        if (away()) web.loadUrl(home + p) else web.evaluateJavascript("location.hash = '${p.drop(1)}'", null)
    }

    override fun onSaveInstanceState(out: Bundle) {
        super.onSaveInstanceState(out)
        web.saveState(out)
    }

    /** Whether another app's page (Grimoire) is open in here, not the Library's own. */
    private fun away() = web.url?.let { Uri.parse(it).host != host } ?: false

    /** Back: from a book to the shelf, from the shelf out. Grimoire minds its own, a page at a time, then the shelf. */
    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (away()) { if (web.canGoBack()) web.goBack() else web.loadUrl(home); return }
        web.evaluateJavascript("(function(){ if (location.hash.length > 1) { location.hash = ''; return true } return false })()") { went ->
            @Suppress("DEPRECATION")
            if (went != "true") super.onBackPressed()
        }
    }

    /** The book a widget asked for, as the page's #hash. */
    private fun page(intent: Intent?): String {
        val id = intent?.data?.lastPathSegment ?: return ""
        return if (id.matches(Regex("[a-z]+"))) "#$id" else ""
    }

    inner class Bridge {
        @JavascriptInterface
        fun glances(json: String) {
            Glances.save(this@MainActivity, json)
            Widgets.refresh(this@MainActivity)
        }

        /** The languages the phone can speak, as tags: "pl-PL,es-ES". Empty until its speech is ready. */
        @JavascriptInterface
        fun voices(): String = tongues

        @JavascriptInterface
        fun say(id: String, text: String, tag: String, rate: Float) {
            val t = tts ?: return
            t.language = Locale.forLanguageTag(tag)
            t.setSpeechRate(rate)
            t.speak(text, TextToSpeech.QUEUE_FLUSH, null, id)
        }

        @JavascriptInterface
        fun hush() { tts?.stop() }
    }

    companion object {
        private const val MIC = 7
        fun open(ctx: android.content.Context, book: String): Intent =
            Intent(ctx, MainActivity::class.java).setAction(Intent.ACTION_VIEW).setData(Uri.parse("library://book/$book"))
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
}
