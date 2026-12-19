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

## Live whiteboard and draw dismissal

Separate add-on: preflight with `remote-live-preflight.sql`, then apply
`remote-live-surface.sql` only to an approved project with the base remote.
It creates two access functions and namespace-specific RLS policies on the
existing Realtime authorization table. It neither creates a data table nor
changes an existing table's rows. Existing Realtime topics follow their
previous policies; only the `sc-ink:` namespace gets the additional guards.
Do not change public access for the whole shared Supabase project.

For shipping, set `VITE_SC_REMOTE_LIVE_SURFACE=1` alongside the original two
remote flags. The feature uses a private, per-pair broadcast topic. The server
authorizes both account and current pairing capability; client transmits only
bounded stroke coordinates, live-view lifecycle and draw-dismiss messages.
No persistence/replay permission is granted. The temporary board does not
modify the local BoardView workspace, and it does not capture the phone screen.
