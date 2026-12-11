# راه‌اندازی حساب رایگان آموزشگاه روی هاست موجود
وضعیت: آماده‌سازی، نه احراز فعال. هزینه جدید بدون تأیید مدیر ممنوع.
## بررسی مدیر هاست (بدون انتشار اطلاعات محرمانه)
۱. در cPanel، وجود MultiPHP Manager یا Select PHP Version و نسخه PHP پشتیبانی‌شده (ترجیحاً 8.3 یا جدیدتر) را بررسی کنید. PDO MySQL، curl، openssl و mbstring لازم‌اند.
۲. در Database Wizard امکان ایجاد پایگاه داده اختصاصی و کاربر مستقل را بررسی کنید. فعلاً نیازی به ساخت حساب واقعی یا اجرای SQL روی پایگاه تولید نیست. SQL در docs/academy-account-schema.sql قرار دارد و پس از آزمون مهاجرت اجرا می‌شود. حساب اجرا تنها دسترسی لازم به داده‌های آموزشگاه را داشته باشد.
۳. در Email Accounts وجود امکان ایجاد نشانی academy@nevisaresearch.ir و Connect Devices برای SMTP امن را بررسی کنید؛ سقف ارسال، هزینه و تحویل را با هاست احراز کنید. در Email Deliverability وضعیت SPF/DKIM را ببینید. رمز و اطلاعات اتصال را در چت یا Git نفرستید.
۴. در File Manager مسیر خصوصی خارج از public_html و دسترسی امن PHP به آن را احراز کنید. کلیدها و پیکربندی فقط آنجا نگهداری شوند. FTPS فعلی سایت حق دسترسی به اسرار جدید ندارد. هیچ داده مخاطب در GitHub قرار نگیرد.
## ساخت Google OAuth Web client
از https://console.cloud.google.com/auth/overview وارد پروژه متعلق به نویسا شوید. اگر پروژه موجود مناسب است همان را استفاده کنید؛ هیچ سرویس پیامکی/پرداختی فعال نکنید.
Branding: نام Nevisa Academy / آموزشگاه نویسا؛ دامنه مجاز nevisaresearch.ir؛ ایمیل پشتیبانی واقعی؛ صفحه اصلی https://nevisaresearch.ir/ ؛ سیاست حریم خصوصی باید قبل از انتشار عمومی واقعی و قابل دسترسی باشد.
Audience: External، ابتدا حالت آزمایشی و کاربران آزمایشی محدود. Clients > Create client > Web application؛ نام Nevisa Academy Web؛ Authorized JavaScript origins: https://nevisaresearch.ir (بدون path یا slash انتهایی). برای GIS popup با دریافت credential و ارسال آن به سرور، نیازی به redirect URI نیست. اگر بعداً جریان redirect انتخاب شد، تنها URI دقیق پیاده‌سازی‌شده اضافه شود.
Scope: openid, email, profile؛ هیچ دسترسی به Gmail، Drive یا Calendar درخواست نشود. فقط Client ID عمومی قابل اشتراک است؛ Client Secret یا فایل JSON اعتبارنامه ارسال نشود.
مستندات: https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid ؛ https://developers.google.com/identity/gsi/web/guides/verify-google-id-token ؛ https://docs.cpanel.net/cpanel/databases/mysql-database-wizard/ ؛ https://docs.cpanel.net/cpanel/email/set-up-mail-client/
## معیار پذیرش پیش از فعال‌سازی
مهاجرت و تنظیمات روی محیط آزمایشی، بررسی دسترسی به Google و ایمیل بدون خرید سرویس؛ ایجاد حساب آزمایشی و ورود مجدد؛ رد توکن نامعتبر/منقضی و audience غلط؛ عدم اتصال خودکار ایمیل تأییدنشده؛ آزمون CSRF، session، جداسازی حساب، حذف حساب و لغو اطلاع‌رسانی. آزمون و درس عمومی بدون ثبت‌نام هم قابل استفاده باشند. اگر دسترسی گوگل یا ایمیل ممکن نبود، ثبت‌نام همچنان غیرفعال بماند و هیچ وعده ارسال پیامک داده نشود.
