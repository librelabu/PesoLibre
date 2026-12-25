#!/bin/sh
# Builds the APK without the Android SDK or Gradle. Run `npm run build` in the main folder first.
# usage: build.sh <platform jar> <r8 jar> <keystore> <out.apk>
# The keystore password is read from KEYSTORE_PASS.
set -eu
cd "$(dirname "$0")/.."
J=$1 R8=$2 KEY=$3 OUT=$4
B=build/plain; rm -rf $B; mkdir -p $B/gen $B/classes $B/dex
version() { sed -n "s/^ *$1 '\{0,1\}\([0-9.]*\)'\{0,1\}$/\1/p" app/build.gradle; }
sed 's#<manifest #<manifest package="com.librelabu.workout" #' app/src/main/AndroidManifest.xml > $B/AndroidManifest.xml
# The browser's icons are of no use here.
cp -r ../dist $B/assets; rm -r $B/assets/icons
aapt2 compile --dir app/src/main/res -o $B/res.zip
aapt2 link -I "$J" --manifest $B/AndroidManifest.xml -A $B/assets --min-sdk-version 26 --target-sdk-version 34 \
  --version-code "$(version versionCode)" --version-name "$(version versionName)" --java $B/gen -o $B/base.apk $B/res.zip
javac -nowarn -source 11 -target 11 -Xlint:-options -cp "$J" -d $B/classes $(find app/src/main/java $B/gen -name '*.java')
java -cp "$R8" com.android.tools.r8.D8 --release --min-api 26 --lib "$J" --output $B/dex $(find $B/classes -name '*.class')
(cd $B/dex && zip -q ../base.apk classes.dex)
zipalign -f 4 $B/base.apk $B/aligned.apk
apksigner sign --ks "$KEY" --ks-pass env:KEYSTORE_PASS --out "$OUT" $B/aligned.apk
