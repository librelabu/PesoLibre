package com.librelabu.workout;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.robolectric.Shadows.shadowOf;

import android.app.Activity;
import android.app.AlarmManager;
import android.app.NotificationManager;
import android.content.Intent;
import android.net.Uri;
import android.os.Looper;
import android.os.Vibrator;
import android.view.ViewGroup;
import android.webkit.WebView;

import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;

/** The Android side. The page itself is tested in tests/browser. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 35)
public class AppTest {
    private final MainActivity app = Robolectric.buildActivity(MainActivity.class).setup().get();
    private final Bridge bridge = new Bridge(app);
    private final WebView web = (WebView) ((ViewGroup) app.findViewById(android.R.id.content)).getChildAt(0);

    private void idle() {
        shadowOf(Looper.getMainLooper()).idle();
    }

    private String lastScript() {
        return shadowOf(web).getLastEvaluatedJavascript();
    }

    @Test
    public void showsThePageAndNothingFromTheNetwork() throws Exception {
        assertEquals(MainActivity.PAGE, shadowOf(web).getLastLoadedUrl());
        assertTrue(app.getAssets().open("index.html").read() > 0);
        assertTrue(web.getSettings().getBlockNetworkLoads());
        assertFalse(web.getSettings().getAllowFileAccess());
        assertEquals(-1, app.checkSelfPermission("android.permission.INTERNET"));
    }

    @Test
    public void readsWhatOlderVersionsSaved() throws Exception {
        File file = new File(app.getFilesDir(), "workout.json");
        assertNull(bridge.load("workout"));
        Files.write(file.toPath(), "{\"n\":\"×é\"}".getBytes(StandardCharsets.UTF_8));
        assertEquals("{\"n\":\"×é\"}", bridge.load("workout"));
        assertTrue(bridge.save("workout", "new"));
        assertEquals("new", bridge.load("workout"));
        assertEquals("nothing half written stays", 1, app.getFilesDir().list((d, n) -> n.startsWith("workout")).length);
        bridge.remove("workout");
        assertFalse(file.exists());
    }

    @Test(expected = IllegalArgumentException.class)
    public void onlyReachesItsOwnFiles() {
        bridge.load("../shared_prefs/rest");
    }

    @Test
    public void backAsksThePageFirst() {
        app.onBackPressed();
        assertTrue(lastScript().contains("pesolibre.back()"));
        shadowOf(web).getLastEvaluatedJavascriptCallback().onReceiveValue("true");
        assertFalse(app.isFinishing());
        app.onBackPressed();
        shadowOf(web).getLastEvaluatedJavascriptCallback().onReceiveValue("false");
        assertTrue(app.isFinishing());
    }

    private void answerPicker(String uri) {
        Intent asked = shadowOf(app).getNextStartedActivityForResult().intent;
        Intent data = uri == null ? null : new Intent().setData(Uri.parse(uri));
        shadowOf(app).receiveResult(asked, uri == null ? Activity.RESULT_CANCELED : Activity.RESULT_OK, data);
        idle();
    }

    @Test
    public void backupGoesOutAndComesIn() {
        String text = "{\"name\": \"it's \\\"×\\\"\"}\n";
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        shadowOf(app.getContentResolver()).registerOutputStream(Uri.parse("content://x/1"), out);
        bridge.exportFile("backup.json", text);
        idle();
        answerPicker("content://x/1");
        assertEquals(text, new String(out.toByteArray(), StandardCharsets.UTF_8));
        assertEquals("pesolibre.exported(true)", lastScript());

        shadowOf(app.getContentResolver())
                .registerInputStream(Uri.parse("content://x/2"), new ByteArrayInputStream(out.toByteArray()));
        bridge.importFile();
        idle();
        answerPicker("content://x/2");
        assertEquals("pesolibre.imported(" + JSONObject.quote(text) + ")", lastScript());

        bridge.importFile();
        idle();
        answerPicker(null);
        assertEquals("pesolibre.imported(null)", lastScript());
    }

    @Test
    public void restSetsAnAlarmThatWorksWithTheAppClosed() throws Exception {
        AlarmManager alarms = app.getSystemService(AlarmManager.class);
        NotificationManager notifications = app.getSystemService(NotificationManager.class);
        // As version 1 saved them.
        RuntimeEnvironment.getApplication().getSharedPreferences("rest", 0).edit().putInt("seconds", 105).putInt("alert", Rest.BOTH).commit();
        assertEquals(105, new JSONObject(bridge.rest()).getInt("seconds"));
        bridge.startRest(105_000);
        assertEquals(1, shadowOf(alarms).getScheduledAlarms().size());
        long endsAt = new JSONObject(bridge.rest()).getLong("endsAt");
        assertTrue(Math.abs(endsAt - System.currentTimeMillis() - 105_000) < 2000);
        bridge.startRest(90_000);
        assertEquals(1, shadowOf(alarms).getScheduledAlarms().size());
        assertEquals(105_000, new JSONObject(bridge.rest()).getLong("length"));

        new Rest().onReceive(app, new Intent());
        assertEquals("Rest is over", notifications.getActiveNotifications()[0].getNotification().extras.getString("android.title"));
        assertTrue(shadowOf(app.getSystemService(Vibrator.class)).isVibrating());
        assertEquals(0, new JSONObject(bridge.rest()).getLong("endsAt"));

        bridge.startRest(1000);
        bridge.stopRest();
        assertEquals(0, shadowOf(alarms).getScheduledAlarms().size());
        assertEquals(0, notifications.getActiveNotifications().length);
        bridge.resetRest();
        assertEquals(90, new JSONObject(bridge.rest()).getInt("seconds"));
    }

    @Test
    public void themeAndFeelDoNotCrash() {
        bridge.showTheme("#101412", "#1a211d", true);
        bridge.showTheme("#f6f4ee", "#ffffff", false);
        bridge.feel(true);
        idle();
        assertEquals(0xfff6f4ee, app.getWindow().getStatusBarColor());
        assertEquals(1f, bridge.textSize(), 0);
    }
}
