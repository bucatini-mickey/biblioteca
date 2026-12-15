package io.github.bucatinimickey.biblioteca

import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.view.WindowInsets
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.WebViewAssetLoader

/**
 * The Library in a WebView: the same files as the web app, served from inside the app at a fixed https address
 * (so its storage and its key stay put between updates). The page tells the widgets what to show through
 * BibliotecaAndroid.glances; a widget opens the app at its book.
 */
class MainActivity : Activity() {
    private lateinit var web: WebView
    private val host = "appassets.androidplatform.net"
    private val home = "https://$host/www/index.html"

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
                startActivity(Intent(Intent.ACTION_VIEW, request.url))
                return true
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

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        val p = page(intent)
        if (p.isNotEmpty()) web.evaluateJavascript("location.hash = '${p.drop(1)}'", null)
    }

    override fun onSaveInstanceState(out: Bundle) {
        super.onSaveInstanceState(out)
        web.saveState(out)
    }

    /** Back: from a book to the shelf, from the shelf out. */
    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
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
    }

    companion object {
        fun open(ctx: android.content.Context, book: String): Intent =
            Intent(ctx, MainActivity::class.java).setAction(Intent.ACTION_VIEW).setData(Uri.parse("library://book/$book"))
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
}
