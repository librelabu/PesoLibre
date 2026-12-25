package com.librelabu.workout;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** Shows the web app, whose files are inside this one, and picks files for it. */
public final class AppActivity extends Activity {
    static final String PAGE = "file:///android_asset/index.html";
    static final int EXPORT = 1, IMPORT = 2;
    private static final int MAX_BYTES = 20_000_000;

    private WebView web;
    /** The text to write once the user has picked where. */
    private String exporting;
    /** The user is in another app to pick a file, and comes back with it. */
    private boolean picking;
    /** The icon to have once the user leaves, or null. */
    private String icon;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setAllowContentAccess(false);
        // The app's own page still loads with this off.
        settings.setAllowFileAccess(false);
        settings.setBlockNetworkLoads(true);
        // The page makes its own text larger, along with the space around it.
        settings.setTextZoom(100);
        web.setWebViewClient(new OnlyOurPage());
        web.addJavascriptInterface(new Bridge(this), "PesoLibreAndroid");
        setContentView(web);
        web.loadUrl(PAGE);
    }

    /** No other page may load here, because it could reach the data through the bridge. */
    private final class OnlyOurPage extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return !PAGE.equals(request.getUrl().toString());
        }

        /** Android stopped the page, for example because memory ran low. */
        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            recreate();
            return true;
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    /** Some phones close an app when its icon changes, so that waits until the user has left. */
    @Override
    protected void onStop() {
        super.onStop();
        if (icon != null && !picking && !isChangingConfigurations()) AppIcon.show(this, icon);
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        web.destroy();
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.pesolibre ? pesolibre.back() : false", went -> {
            if (!"true".equals(went)) super.onBackPressed();
        });
    }

    // ---- For the bridge ----

    void feel(int kind) {
        web.performHapticFeedback(kind);
    }

    void showTheme(int bg, int paper, boolean dark) {
        Window window = getWindow();
        window.setBackgroundDrawable(new ColorDrawable(bg));
        window.setStatusBarColor(bg);
        window.setNavigationBarColor(paper);
        window.getDecorView().setSystemUiVisibility(dark ? 0
                : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
    }

    void showIcon(String color) {
        icon = color;
    }

    void askForNotifications() {
        if (Build.VERSION.SDK_INT >= 33) {
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 0);
        }
    }

    void exportFile(String name, String text) {
        exporting = text;
        pick(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/json").putExtra(Intent.EXTRA_TITLE, name), EXPORT);
    }

    void importFile() {
        pick(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*"), IMPORT);
    }

    // ---- Files ----

    private void pick(Intent intent, int request) {
        try {
            startActivityForResult(intent.addCategory(Intent.CATEGORY_OPENABLE), request);
            picking = true;
        } catch (ActivityNotFoundException e) {
            answer(request, false);
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        picking = false;
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (uri == null) answer(request, null);
        else if (request == EXPORT) answer(request, write(uri));
        else if (request == IMPORT) answer(request, read(uri));
    }

    /** Tells the page how it went. Null means that the user changed their mind. */
    private void answer(int request, Object value) {
        String text = value instanceof String ? JSONObject.quote((String) value) : String.valueOf(value);
        // Something that isn't a backup makes the page say that nothing changed.
        if (request == IMPORT && Boolean.FALSE.equals(value)) text = "''";
        web.evaluateJavascript("pesolibre." + (request == EXPORT ? "exported" : "imported") + "(" + text + ")", null);
        if (request == EXPORT) exporting = null;
    }

    private boolean write(Uri uri) {
        // Android may have closed the app while the user was picking.
        String text = exporting != null ? exporting : new Bridge(this).load("workout");
        if (text == null) return false;
        try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
            if (out == null) return false;
            out.write(text.getBytes(StandardCharsets.UTF_8));
            return true;
        } catch (IOException | RuntimeException e) {
            return false;
        }
    }

    /** The text of a file, or false. */
    private Object read(Uri uri) {
        try (InputStream in = getContentResolver().openInputStream(uri)) {
            if (in == null) return false;
            ByteArrayOutputStream bytes = new ByteArrayOutputStream();
            byte[] buffer = new byte[8192];
            for (int n; (n = in.read(buffer)) > 0; ) {
                bytes.write(buffer, 0, n);
                if (bytes.size() > MAX_BYTES) return false;
            }
            return bytes.toString("UTF-8");
        } catch (IOException | RuntimeException e) {
            return false;
        }
    }
}
