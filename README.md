# نَفَس - رفيق التعافي

تطبيق Android (Capacitor) لمساعدة المستخدم على الإقلاع عن التدخين ومتابعة التعافي.

## رفع المشروع على GitHub وبناء APK

1. أنشئ مستودعاً جديداً على GitHub.
2. ارفع محتويات هذا المجلد إلى المستودع:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Nafas app"
   git branch -M main
   git remote add origin https://github.com/<username>/<repo>.git
   git push -u origin main
   ```
3. افتح تبويب **Actions** في مستودع GitHub. سيعمل workflow `Build APK` تلقائياً.
4. بعد اكتمال البناء، افتح آخر تشغيل (run) وحمّل ملف APK من قسم **Artifacts** باسم `Nafas-App-APK`.
5. ثبّت ملف `app-debug.apk` على جهاز Android (فعّل "تثبيت من مصادر غير معروفة").

## هيكل المشروع

- `www/` : واجهة الويب (HTML/CSS/JS).
- `capacitor.config.json` : إعدادات Capacitor.
- `.github/workflows/build-apk.yml` : بناء APK تلقائياً.
