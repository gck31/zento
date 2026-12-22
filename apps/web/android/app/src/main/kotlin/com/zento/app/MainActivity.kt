package com.zento.app

import android.os.Bundle
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import com.getcapacitor.BridgeActivity
import com.zento.app.widget.WidgetBridgePlugin
import com.zento.app.widget.ZentoWidgetRefreshWorker

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        // Local (non-npm) plugins must be registered before super.onCreate.
        registerPlugin(WidgetBridgePlugin::class.java)
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        ZentoWidgetRefreshWorker.schedule(this)

        lateinit var backCallback: OnBackPressedCallback
        backCallback = object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                val webView = bridge?.webView
                if (webView == null) {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                    isEnabled = true
                    return
                }
                webView.evaluateJavascript(
                    "(function(){var ev=new CustomEvent('zento:android-back',{cancelable:true});return window.dispatchEvent(ev);})()"
                ) { result ->
                    if (isFinishing || isDestroyed) return@evaluateJavascript
                    if (result != "false") {
                        backCallback.isEnabled = false
                        onBackPressedDispatcher.onBackPressed()
                        backCallback.isEnabled = true
                    }
                }
            }
        }
        onBackPressedDispatcher.addCallback(this, backCallback)
    }
}
