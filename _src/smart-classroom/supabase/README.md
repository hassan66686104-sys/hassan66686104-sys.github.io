المخطط مطبّق على مشروع Supabase عبر ترحيلين:
- `smart_classroom_schema`: الجداول `sc_*`، سياسات RLS (كل معلم يرى بياناته فقط)، مشغلات `updated_at` وسجل التعديلات `sc_audit`، وإضافة الجداول إلى Realtime.
- `smart_classroom_tighten_helpers`: سحب صلاحية تنفيذ دوال التحقق من الزوار.

يمكن عرضها من لوحة Supabase: Database → Migrations.

## Display remote

Before enabling `VITE_SC_DISPLAY_REMOTE=1`, run `remote-preflight.sql` in the
Smart Classroom project. The three remote objects should be absent and the
`supabase_realtime` publication present. Apply `remote-control.sql` as one
transaction. Do not publish the remote UI before a signed-in smoke test of the
RPC, authenticated table access and the Postgres Changes feed. No old tables,
coin state, student records or user accounts are changed.

Pairing is same-account and screen-specific. The displayed code is single-use
with five-minute validity; a connection is valid for up to two hours. Screen
and phone capabilities are memory-only; reloading requires new pairing. Each
command is claimed at most once, has an expiry, and gets an applied/declined
acknowledgement from the screen. Do not reconnect/replay a timed-out command.
Browser volume is limited to the app (not OS volume or embedded websites).
