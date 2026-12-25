package com.librelabu.workout;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.media.Ringtone;
import android.media.RingtoneManager;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;

/** The rest timer. An alarm ends it, so it still goes off with the screen locked. */
public final class Rest extends BroadcastReceiver {
    private static final String RUNNING = "rest_running", OVER = "rest_over", OVER_QUIET = "rest_over_quiet";
    /** What happens when the rest is over. */
    static final int SOUND = 1, VIBRATE = 2, BOTH = SOUND | VIBRATE, SILENT = 0;
    private static final int NOTIFICATION = 1;

    static int seconds(Context c) {
        return prefs(c).getInt("seconds", 90);
    }

    static void setSeconds(Context c, int seconds) {
        prefs(c).edit().putInt("seconds", seconds).apply();
    }

    static int alert(Context c) {
        return prefs(c).getInt("alert", BOTH);
    }

    /** Saves the choice and lets the user hear or feel it. */
    static void setAlert(Context c, int alert) {
        prefs(c).edit().putInt("alert", alert).apply();
        if ((alert & SOUND) != 0) playSound(c);
        if ((alert & VIBRATE) != 0) vibrate(c);
    }

    private static void playSound(Context c) {
        Ringtone tone = RingtoneManager.getRingtone(c.getApplicationContext(),
                RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION));
        if (tone != null) tone.play();
    }

    private static void vibrate(Context c) {
        c.getSystemService(Vibrator.class).vibrate(
                VibrationEffect.createWaveform(new long[]{0, 350, 200, 350, 200, 350}, -1),
                new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build());
    }

    /** When the running rest ends, or 0. */
    static long endsAt(Context c) {
        return prefs(c).getLong("endsAt", 0);
    }

    /** How long the running rest is in total. */
    static long length(Context c) {
        return prefs(c).getLong("length", 1);
    }

    /** Starts a rest, or moves the end of the one that is running. */
    static void start(Context c, long millis) {
        long endsAt = System.currentTimeMillis() + millis;
        boolean running = endsAt(c) > System.currentTimeMillis();
        long length = running ? Math.max(length(c), millis) : millis;
        prefs(c).edit().putLong("endsAt", endsAt).putLong("length", length).apply();
        AlarmManager alarms = c.getSystemService(AlarmManager.class);
        if (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()) {
            alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, endsAt, alarm(c));
        } else {
            alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, endsAt, alarm(c));
        }
        notifications(c).notify(NOTIFICATION, builder(c, RUNNING)
                .setContentTitle("Resting")
                .setOngoing(true)
                .setWhen(endsAt)
                .setShowWhen(true)
                .setUsesChronometer(true)
                .setChronometerCountDown(true)
                .build());
    }

    static void stop(Context c) {
        prefs(c).edit().remove("endsAt").apply();
        c.getSystemService(AlarmManager.class).cancel(alarm(c));
        notifications(c).cancel(NOTIFICATION);
    }

    /** Forgets the length and the alert the user picked. */
    static void reset(Context c) {
        stop(c);
        prefs(c).edit().clear().apply();
    }

    @Override
    public void onReceive(Context c, Intent intent) {
        if (!prefs(c).contains("endsAt")) return;
        prefs(c).edit().remove("endsAt").apply();
        boolean sound = (alert(c) & SOUND) != 0;
        if ((alert(c) & VIBRATE) != 0) vibrate(c);
        NotificationManager n = notifications(c);
        // The notification brings its own sound, unless the user has turned notifications off.
        if (sound && !n.areNotificationsEnabled()) playSound(c);
        n.cancel(NOTIFICATION);
        n.notify(NOTIFICATION, builder(c, sound ? OVER : OVER_QUIET)
                .setContentTitle("Rest is over")
                .setContentText("Time for your next set.")
                .setAutoCancel(true)
                .setTimeoutAfter(60_000)
                .build());
    }

    private static Notification.Builder builder(Context c, String channel) {
        Intent open = new Intent(c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return new Notification.Builder(c, channel)
                .setSmallIcon(R.drawable.ic_timer)
                .setColor(c.getColor(R.color.brand))
                .setCategory(Notification.CATEGORY_ALARM)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setContentIntent(PendingIntent.getActivity(c, 0, open, PendingIntent.FLAG_IMMUTABLE));
    }

    private static NotificationManager notifications(Context c) {
        NotificationManager n = c.getSystemService(NotificationManager.class);
        n.createNotificationChannel(
                new NotificationChannel(RUNNING, "Rest countdown", NotificationManager.IMPORTANCE_LOW));
        NotificationChannel over =
                new NotificationChannel(OVER, "Rest is over", NotificationManager.IMPORTANCE_HIGH);
        over.enableVibration(false); // onReceive vibrates, so it works without notifications too.
        n.createNotificationChannel(over);
        // A channel's sound can't be changed later, so the quiet choices have their own.
        NotificationChannel quiet = new NotificationChannel(
                OVER_QUIET, "Rest is over, no sound", NotificationManager.IMPORTANCE_HIGH);
        quiet.enableVibration(false);
        quiet.setSound(null, null);
        n.createNotificationChannel(quiet);
        return n;
    }

    private static PendingIntent alarm(Context c) {
        return PendingIntent.getBroadcast(c, 0, new Intent(c, Rest.class), PendingIntent.FLAG_IMMUTABLE);
    }

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("rest", Context.MODE_PRIVATE);
    }
}
