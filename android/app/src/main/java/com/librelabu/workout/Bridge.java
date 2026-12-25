package com.librelabu.workout;

import android.content.res.Configuration;
import android.graphics.Color;
import android.view.HapticFeedbackConstants;
import android.webkit.JavascriptInterface;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;

/** What the page can ask of the phone. The other side of this is src/platform/android.ts. */
final class Bridge {
    private final AppActivity app;

    Bridge(AppActivity app) {
        this.app = app;
    }

    // ---- Data, one file for each name. Versions before 2.0 kept it in the same "workout" file. ----

    private File file(String name) {
        if (!name.matches("[a-z0-9-]{1,40}")) throw new IllegalArgumentException(name);
        return new File(app.getFilesDir(), name + ".json");
    }

    @JavascriptInterface
    public String load(String name) {
        try {
            File file = file(name);
            return file.exists() ? new String(Files.readAllBytes(file.toPath()), StandardCharsets.UTF_8) : null;
        } catch (IOException e) {
            return null;
        }
    }

    /** Writes to a new file first, so that a crash never leaves half of one. */
    @JavascriptInterface
    public boolean save(String name, String text) {
        File file = file(name), next = new File(file.getPath() + ".tmp");
        try {
            try (FileOutputStream out = new FileOutputStream(next)) {
                out.write(text.getBytes(StandardCharsets.UTF_8));
                out.getFD().sync();
            }
            Files.move(next.toPath(), file.toPath(), StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
            return true;
        } catch (IOException e) {
            return false;
        }
    }

    @JavascriptInterface
    public void remove(String name) {
        file(name).delete();
    }

    // ---- Look and feel ----

    @JavascriptInterface
    public void feel(boolean strong) {
        app.runOnUiThread(() -> app.feel(strong ? HapticFeedbackConstants.LONG_PRESS : HapticFeedbackConstants.VIRTUAL_KEY));
    }

    @JavascriptInterface
    public boolean isDark() {
        int night = app.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
        return night == Configuration.UI_MODE_NIGHT_YES;
    }

    @JavascriptInterface
    public float textSize() {
        return app.getResources().getConfiguration().fontScale;
    }

    @JavascriptInterface
    public void showTheme(String bg, String paper, boolean dark) {
        app.runOnUiThread(() -> app.showTheme(Color.parseColor(bg), Color.parseColor(paper), dark));
    }

    @JavascriptInterface
    public void showIcon(String color) {
        app.runOnUiThread(() -> app.showIcon(color));
    }

    // ---- Backup files ----

    @JavascriptInterface
    public void exportFile(String name, String text) {
        app.runOnUiThread(() -> app.exportFile(name, text));
    }

    @JavascriptInterface
    public void importFile() {
        app.runOnUiThread(app::importFile);
    }

    // ---- Rest timer ----

    @JavascriptInterface
    public String rest() {
        try {
            return new JSONObject().put("seconds", Rest.seconds(app)).put("alert", Rest.alert(app))
                    .put("endsAt", Rest.endsAt(app)).put("length", Rest.length(app)).toString();
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    @JavascriptInterface
    public void setRestSeconds(int seconds) {
        Rest.setSeconds(app, seconds);
    }

    @JavascriptInterface
    public void setRestAlert(int alert) {
        Rest.setAlert(app, alert);
    }

    @JavascriptInterface
    public void startRest(int millis) {
        app.runOnUiThread(app::askForNotifications);
        Rest.start(app, millis);
    }

    @JavascriptInterface
    public void stopRest() {
        Rest.stop(app);
    }

    @JavascriptInterface
    public void resetRest() {
        Rest.reset(app);
    }
}
