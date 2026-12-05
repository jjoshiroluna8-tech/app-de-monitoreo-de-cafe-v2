from pathlib import Path

manifest_path = Path("android/app/src/main/AndroidManifest.xml")
content = manifest_path.read_text(encoding="utf-8")

if 'android:usesCleartextTraffic="true"' not in content:
    content = content.replace(
        "<application",
        '<application android:usesCleartextTraffic="true"',
        1,
    )

permissions_block = """    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
    <uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />
    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />
    <uses-feature android:name="android.hardware.camera" android:required="false" />
    <uses-feature android:name="android.hardware.camera.autofocus" android:required="false" />"""

target_perm = '    <uses-permission android:name="android.permission.INTERNET" />'
if target_perm in content:
    content = content.replace(target_perm, permissions_block, 1)
else:
    content = content.replace("<application", permissions_block + "\n    <application", 1)

queries_block = """    <queries>
        <intent>
            <action android:name="android.media.action.IMAGE_CAPTURE" />
        </intent>
        <intent>
            <action android:name="android.intent.action.PICK" />
            <data android:mimeType="image/*" />
        </intent>
    </queries>
</manifest>"""

if "<queries>" not in content:
    content = content.replace("</manifest>", queries_block, 1)

manifest_path.write_text(content, encoding="utf-8")
print("AndroidManifest.xml actualizado correctamente.")
