package app.lovable.melodyflow_harmony_hub.twa;

import android.Manifest;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Build;
import android.view.View;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.activity.OnBackPressedCallback;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {
    private static final int CADENCE_BG_COLOR = Color.parseColor("#3E4B62");
    private static final int CADENCE_NAV_COLOR = Color.parseColor("#19222F");
    private static final long DOUBLE_BACK_WINDOW_MS = 2000L;
    private static final String AUDIO_HOOK_JS =
        "(function(){" +
        "  if (window.__cadenceAudioHooked) return;" +
        "  window.__cadenceAudioHooked = true;" +
        "  var origPlay = HTMLAudioElement.prototype.play;" +
        "  HTMLAudioElement.prototype.play = function() {" +
        "    window.__cadenceAudio = this;" +
        "    return origPlay.apply(this, arguments);" +
        "  };" +
        "})()";
    private OnBackPressedCallback playerBackCallback;
    private long lastBackPressMs = 0L;

    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(NativeMediaPlugin.class);
        super.onCreate(savedInstanceState);
        setupDynamicSystemBarInsets();
        if (getBridge() != null) {
            getBridge().addWebViewListener(new WebViewListener() {
                @Override
                public void onPageCommitVisible(WebView view, String url) {
                    view.evaluateJavascript(AUDIO_HOOK_JS, null);
                }
            });
            if (getBridge().getWebView() != null) {
                getBridge().getWebView().evaluateJavascript(AUDIO_HOOK_JS, null);
            }
        }
        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) {
            ActivityCompat.requestPermissions(this, new String[]{Manifest.permission.POST_NOTIFICATIONS}, 9042);
        }

        // Registered after super.onCreate so it runs before Capacitor's AppPlugin back handler.
        // 1) Closes the full-screen Now Playing overlay if open.
        // 2) If not on Home (/), navigates to Home via the TabBar link without interrupting audio.
        // 3) On Home, double-tap Back within 2s closes the app.
        playerBackCallback = new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView webView = getBridge() != null ? getBridge().getWebView() : null;
                if (webView == null) {
                    handleHomeBackPress();
                    return;
                }
                String script =
                    "(function() {" +
                    "  var btn = document.querySelector('button[title=\"Close player\"][aria-label=\"Close\"]');" +
                    "  if (btn && btn.getClientRects().length > 0) {" +
                    "    var hiddenParent = btn.closest('[aria-hidden=\"true\"]');" +
                    "    if (!hiddenParent) { btn.click(); return 'closed_player'; }" +
                    "  }" +
                    "  if (location.pathname !== '/') {" +
                    "    var homeLink = document.querySelector('nav a[href=\"/\"]');" +
                    "    if (homeLink) { homeLink.click(); return 'went_home'; }" +
                    "    location.assign('/'); return 'went_home';" +
                    "  }" +
                    "  return 'at_home';" +
                    "})()";
                webView.evaluateJavascript(script, result -> {
                    if ("\"closed_player\"".equals(result) || "\"went_home\"".equals(result)) {
                        lastBackPressMs = 0L;
                        return;
                    }
                    handleHomeBackPress();
                });
            }
        };
        getOnBackPressedDispatcher().addCallback(this, playerBackCallback);
    }

    private void setupDynamicSystemBarInsets() {
        View decorView = getWindow().getDecorView();
        decorView.setBackgroundColor(CADENCE_BG_COLOR);
        getWindow().setStatusBarColor(CADENCE_BG_COLOR);
        getWindow().setNavigationBarColor(CADENCE_NAV_COLOR);

        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getWindow(), decorView);
        if (controller != null) {
            controller.setAppearanceLightStatusBars(false);
            controller.setAppearanceLightNavigationBars(false);
        }

        View contentView = findViewById(android.R.id.content);
        if (contentView == null) return;
        contentView.setBackgroundColor(CADENCE_BG_COLOR);

        ViewCompat.setOnApplyWindowInsetsListener(contentView, (view, windowInsets) -> {
            Insets systemBars = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
            );
            Insets ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
            int bottomInset = windowInsets.isVisible(WindowInsetsCompat.Type.ime())
                ? Math.max(systemBars.bottom, ime.bottom)
                : systemBars.bottom;

            view.setPadding(systemBars.left, systemBars.top, systemBars.right, bottomInset);
            return WindowInsetsCompat.CONSUMED;
        });
        ViewCompat.requestApplyInsets(contentView);
    }

    private void handleHomeBackPress() {
        long now = System.currentTimeMillis();
        if (now - lastBackPressMs <= DOUBLE_BACK_WINDOW_MS) {
            finish();
        } else {
            lastBackPressMs = now;
            Toast.makeText(this, "Press back again to exit", Toast.LENGTH_SHORT).show();
        }
    }

    private void forwardBackPress() {
        if (playerBackCallback == null) return;
        playerBackCallback.setEnabled(false);
        try {
            getOnBackPressedDispatcher().onBackPressed();
        } finally {
            playerBackCallback.setEnabled(true);
        }
    }
}
