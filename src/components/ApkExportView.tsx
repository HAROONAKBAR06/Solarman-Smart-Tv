import { useMemo, useState } from 'react';
import { Check, Copy, Download, Smartphone, Terminal } from 'lucide-react';

type TargetMode = 'solarview' | 'solarman_web';

function buildManifestXml(): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.solarview.tv">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <!-- Android TV Leanback & No-Touchscreen Support -->
    <uses-feature
        android:name="android.software.leanback"
        android:required="false" />
    <uses-feature
        android:name="android.hardware.touchscreen"
        android:required="false" />

    <application
        android:allowBackup="true"
        android:label="SolarView TV"
        android:supportsRtl="true"
        android:usesCleartextTraffic="true"
        android:theme="@android:style/Theme.NoTitleBar.Fullscreen">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:screenOrientation="landscape"
            android:configChanges="orientation|screenSize|keyboardHidden">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
                <category android:name="android.intent.category.LEANBACK_LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>`;
}

function buildMainActivityKt(targetUrl: string): string {
  const escapedUrl = targetUrl.replace(/"/g, '\\"');
  return `package com.solarview.tv

import android.annotation.SuppressLint
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Toast
import androidx.activity.ComponentActivity
import kotlin.math.max
import kotlin.math.min

class MainActivity : ComponentActivity() {

    private lateinit var webView: WebView
    private lateinit var cursorOverlay: VirtualCursorView
    private var virtualMouseEnabled = true
    private var cursorX = 640f
    private var cursorY = 360f
    private var holdStep = 14f

    private val handler = Handler(Looper.getMainLooper())
    private var activeDirectionKey: Int? = null

    private val moveRunnable = object : Runnable {
        override fun run() {
            val key = activeDirectionKey ?: return
            holdStep = min(42f, holdStep + 2.5f)
            when (key) {
                KeyEvent.KEYCODE_DPAD_UP -> cursorY = max(8f, cursorY - holdStep)
                KeyEvent.KEYCODE_DPAD_DOWN -> cursorY = min(webView.height - 8f, cursorY + holdStep)
                KeyEvent.KEYCODE_DPAD_LEFT -> cursorX = max(8f, cursorX - holdStep)
                KeyEvent.KEYCODE_DPAD_RIGHT -> cursorX = min(webView.width - 8f, cursorX + holdStep)
            }
            // Edge auto-scroll
            if (cursorY > webView.height - 40f) webView.scrollBy(0, 32)
            if (cursorY < 40f) webView.scrollBy(0, -32)

            cursorOverlay.updatePos(cursorX, cursorY, virtualMouseEnabled)
            dispatchHover(cursorX, cursorY)
            handler.postDelayed(this, 16L)
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        val root = FrameLayout(this)
        webView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.databaseEnabled = true
            settings.useWideViewPort = true
            settings.loadWithOverviewMode = true
            settings.mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
            settings.userAgentString =
                "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
            CookieManager.getInstance().setAcceptCookie(true)
            CookieManager.getInstance().setAcceptThirdPartyCookies(this, true)
            webViewClient = WebViewClient()
            webChromeClient = WebChromeClient()
            loadUrl("${escapedUrl}")
        }

        cursorOverlay = VirtualCursorView(this)
        root.addView(webView, FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ))
        root.addView(cursorOverlay, FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ))
        setContentView(root)

        root.post {
            cursorX = root.width / 2f
            cursorY = root.height / 2f
            cursorOverlay.updatePos(cursorX, cursorY, virtualMouseEnabled)
        }
    }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        val code = event.keyCode

        // Toggle Virtual Mouse Mode with MENU, INFO, or Blue/Yellow TV remote button
        if (event.action == KeyEvent.ACTION_DOWN &&
            (code == KeyEvent.KEYCODE_MENU || code == KeyEvent.KEYCODE_PROG_BLUE || code == KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE)
        ) {
            virtualMouseEnabled = !virtualMouseEnabled
            cursorOverlay.updatePos(cursorX, cursorY, virtualMouseEnabled)
            Toast.makeText(
                this,
                if (virtualMouseEnabled) "Virtual Mouse ON" else "TV D-Pad Focus ON",
                Toast.LENGTH_SHORT
            ).show()
            return true
        }

        if (!virtualMouseEnabled) {
            if (event.action == KeyEvent.ACTION_DOWN && code == KeyEvent.KEYCODE_BACK && webView.canGoBack()) {
                webView.goBack()
                return true
            }
            return super.dispatchKeyEvent(event)
        }

        val isDpadDir = code == KeyEvent.KEYCODE_DPAD_UP ||
            code == KeyEvent.KEYCODE_DPAD_DOWN ||
            code == KeyEvent.KEYCODE_DPAD_LEFT ||
            code == KeyEvent.KEYCODE_DPAD_RIGHT

        if (isDpadDir) {
            if (event.action == KeyEvent.ACTION_DOWN) {
                if (activeDirectionKey != code) {
                    activeDirectionKey = code
                    holdStep = 14f
                    handler.removeCallbacks(moveRunnable)
                    handler.post(moveRunnable)
                }
            } else if (event.action == KeyEvent.ACTION_UP && activeDirectionKey == code) {
                activeDirectionKey = null
                handler.removeCallbacks(moveRunnable)
            }
            return true
        }

        if ((code == KeyEvent.KEYCODE_DPAD_CENTER || code == KeyEvent.KEYCODE_ENTER) &&
            event.action == KeyEvent.ACTION_DOWN
        ) {
            simulateTap(cursorX, cursorY)
            return true
        }

        if (code == KeyEvent.KEYCODE_BACK && event.action == KeyEvent.ACTION_DOWN) {
            if (webView.canGoBack()) {
                webView.goBack()
                return true
            }
        }

        return super.dispatchKeyEvent(event)
    }

    private fun dispatchHover(x: Float, y: Float) {
        val now = SystemClock.uptimeMillis()
        val hover = MotionEvent.obtain(now, now, MotionEvent.ACTION_HOVER_MOVE, x, y, 0)
        webView.dispatchGenericMotionEvent(hover)
        hover.recycle()
    }

    private fun simulateTap(x: Float, y: Float) {
        val downTime = SystemClock.uptimeMillis()
        val down = MotionEvent.obtain(downTime, downTime, MotionEvent.ACTION_DOWN, x, y, 0)
        val up = MotionEvent.obtain(downTime, downTime + 45, MotionEvent.ACTION_UP, x, y, 0)
        webView.dispatchTouchEvent(down)
        webView.dispatchTouchEvent(up)
        down.recycle()
        up.recycle()
    }

    private class VirtualCursorView(context: android.content.Context) : View(context) {
        private var cx = 640f
        private var cy = 360f
        private var visibleCursor = true

        private val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#F59E0B")
            style = Paint.Style.FILL
        }
        private val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#090D16")
            style = Paint.Style.STROKE
            strokeWidth = 4f
        }

        fun updatePos(x: Float, y: Float, enabled: Boolean) {
            cx = x
            cy = y
            visibleCursor = enabled
            invalidate()
        }

        override fun onDraw(canvas: Canvas) {
            super.onDraw(canvas)
            if (!visibleCursor) return
            val path = Path().apply {
                moveTo(cx, cy)
                lineTo(cx + 12f, cy + 36f)
                lineTo(cx + 20f, cy + 22f)
                lineTo(cx + 36f, cy + 16f)
                close()
            }
            canvas.drawPath(path, fillPaint)
            canvas.drawPath(path, strokePaint)
        }
    }
}`;
}

export function ApkExportView() {
  const [targetMode, setTargetMode] = useState<TargetMode>('solarview');
  const [customUrl, setCustomUrl] = useState(() =>
    typeof window !== 'undefined' ? window.location.origin : 'http://192.168.1.50:3000'
  );
  const [activeFile, setActiveFile] = useState<'MainActivity.kt' | 'AndroidManifest.xml'>('MainActivity.kt');
  const [copied, setCopied] = useState(false);

  const resolvedUrl = targetMode === 'solarman_web' ? 'https://home.solarmanpv.com/login' : customUrl;

  const files = useMemo(
    () => ({
      'MainActivity.kt': buildMainActivityKt(resolvedUrl),
      'AndroidManifest.xml': buildManifestXml(),
    }),
    [resolvedUrl]
  );

  const activeContent = files[activeFile];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const downloadFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Android TV APK Wrapper Project</h1>
          <p className="text-sm text-slate-400 mt-1">
            Compile a native Android TV APK with Leanback launcher support, screen wake-lock, and an in-app TV remote
            virtual mouse overlay.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => downloadFile('MainActivity.kt', files['MainActivity.kt'])}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm flex items-center gap-2 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Download MainActivity.kt</span>
          </button>
          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => downloadFile('AndroidManifest.xml', files['AndroidManifest.xml'])}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-medium text-sm flex items-center gap-2 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Download Manifest</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Target URL & Build Instructions */}
        <section className="lg:col-span-5 rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-amber-400" />
              <span>1. Choose APK Start URL</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Point the APK at this 10-foot SolarView TV Dashboard (recommended) or directly at the SolarmanPV web
              portal with native remote mouse control.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => setTargetMode('solarview')}
              className={`p-3 rounded-xl border text-left text-xs ${
                targetMode === 'solarview'
                  ? 'bg-amber-500/15 border-amber-500 text-white'
                  : 'bg-slate-900 border-slate-800 text-slate-300'
              }`}
            >
              <p className="font-semibold text-sm">SolarView TV App</p>
              <p className="text-slate-400 mt-1">Open API live dashboard + D-Pad UI</p>
            </button>
            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => setTargetMode('solarman_web')}
              className={`p-3 rounded-xl border text-left text-xs ${
                targetMode === 'solarman_web'
                  ? 'bg-amber-500/15 border-amber-500 text-white'
                  : 'bg-slate-900 border-slate-800 text-slate-300'
              }`}
            >
              <p className="font-semibold text-sm">SolarmanPV Portal</p>
              <p className="text-slate-400 mt-1">home.solarmanpv.com/login + Mouse</p>
            </button>
          </div>

          {targetMode === 'solarview' && (
            <div>
              <label htmlFor="apk-url" className="block text-xs font-medium text-slate-300 mb-1.5">
                Server / Local LAN URL embedded in APK
              </label>
              <input
                id="apk-url"
                type="url"
                data-tv-focusable="true"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono-tabular text-xs focus:border-amber-400 focus:outline-none"
              />
            </div>
          )}

          <div className="pt-3 border-t border-slate-800 space-y-3 text-xs text-slate-300">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Terminal className="w-4 h-4 text-emerald-400" />
              <span>2. Build & Sideload to Your Living Room TV</span>
            </div>
            <ol className="list-decimal list-inside space-y-2 text-slate-400 leading-relaxed">
              <li>Create an Empty Views Activity project in Android Studio (Kotlin, minSdk 24).</li>
              <li>
                Replace <span className="font-mono-tabular text-slate-200">MainActivity.kt</span> and{' '}
                <span className="font-mono-tabular text-slate-200">AndroidManifest.xml</span> with the generated files.
              </li>
              <li>
                Build the signed APK (<span className="font-mono-tabular text-slate-200">Build → Build APK(s)</span>).
              </li>
              <li>
                Install on your Android TV / Google TV over Wi-Fi using{' '}
                <span className="font-mono-tabular text-amber-300">adb connect TV_IP && adb install app-debug.apk</span>.
              </li>
            </ol>
          </div>
        </section>

        {/* Right: Code Viewer */}
        <section className="lg:col-span-7 rounded-2xl bg-[#0F172A] border border-slate-800 overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 bg-slate-900/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {(['MainActivity.kt', 'AndroidManifest.xml'] as const).map((fname) => (
                <button
                  key={fname}
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => setActiveFile(fname)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono-tabular whitespace-nowrap ${
                    activeFile === fname
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {fname}
                </button>
              ))}
            </div>

            <button
              type="button"
              data-tv-focusable="true"
              onClick={handleCopy}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 flex items-center gap-1.5"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Code'}</span>
            </button>
          </div>

          <pre className="p-5 text-xs font-mono-tabular text-slate-200 overflow-auto max-h-[540px] leading-relaxed">
            <code>{activeContent}</code>
          </pre>
        </section>
      </div>
    </div>
  );
}
