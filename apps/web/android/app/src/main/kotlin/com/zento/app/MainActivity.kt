package com.zento.app

import android.os.Bundle
import com.getcapacitor.BridgeActivity
import com.zento.app.widget.WidgetBridgePlugin

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        // Local (non-npm) plugins must be registered before super.onCreate.
        registerPlugin(WidgetBridgePlugin::class.java)
        super.onCreate(savedInstanceState)
    }
}
