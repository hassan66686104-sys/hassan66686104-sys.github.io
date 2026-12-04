المخطط مطبّق على مشروع Supabase عبر ترحيلين:
- `smart_classroom_schema`: الجداول `sc_*`، سياسات RLS (كل معلم يرى بياناته فقط)، مشغلات `updated_at` وسجل التعديلات `sc_audit`، وإضافة الجداول إلى Realtime.
- `smart_classroom_tighten_helpers`: سحب صلاحية تنفيذ دوال التحقق من الزوار.

يمكن عرضها من لوحة Supabase: Database → Migrations.
