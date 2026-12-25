package com.librelabu.workout;

import android.content.ComponentName;
import android.content.Context;
import android.content.pm.PackageManager;

import java.util.Arrays;
import java.util.Locale;

/** The colour of the icon on the home screen. The manifest has an entry for each one, and only one of them is on. */
final class AppIcon {
    private static final String[] COLORS = {"green", "blue", "purple", "pink", "orange", "yellow", "black", "cream"};

    private AppIcon() {
    }

    /** Does nothing for the colour that is already there, or one that doesn't exist. */
    static void show(Context c, String color) {
        if (!Arrays.asList(COLORS).contains(color)) return;
        // The new one first, so there is never a moment without any.
        turn(c, color, true);
        for (String other : COLORS) if (!other.equals(color)) turn(c, other, false);
    }

    private static void turn(Context c, String color, boolean on) {
        PackageManager packages = c.getPackageManager();
        ComponentName entry = new ComponentName(c, entry(color));
        int now = packages.getComponentEnabledSetting(entry);
        boolean isOn = now == PackageManager.COMPONENT_ENABLED_STATE_DEFAULT
                ? color.equals(COLORS[0]) : now == PackageManager.COMPONENT_ENABLED_STATE_ENABLED;
        if (isOn == on) return;
        packages.setComponentEnabledSetting(entry,
                on ? PackageManager.COMPONENT_ENABLED_STATE_ENABLED : PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
                PackageManager.DONT_KILL_APP);
    }

    /** Green keeps the name from before there were colours, so that icons already on a home screen still work. */
    private static String entry(String color) {
        String name = color.equals(COLORS[0]) ? "MainActivity"
                : "Icon" + color.substring(0, 1).toUpperCase(Locale.ROOT) + color.substring(1);
        return "com.librelabu.workout." + name;
    }
}
