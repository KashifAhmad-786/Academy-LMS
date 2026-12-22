import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyWebhookSecret } from "@/lib/webhook-auth";
import { messageLogCallbackSchema } from "@/lib/validators/schemas";

export const dynamic = "force-dynamic";

/**
 * POST /api/automation/message-log
 * Protected by `x-webhook-secret` header (timing-safe comparison).
 *
 * Called by n8n AFTER attempting SMTP delivery:
 *  - Idempotently upserts `message_log` by `dedupe_key`.
 *  - Never downgrades an already-`sent` record back to `failed` or `pending`.
 *  - Only sets `attendance.alert_sent = true` when `message_type === 'absence_alert'`
 *    AND `status === 'sent'`.
 */
export async function POST(request: Request) {
  if (!verifyWebhookSecret(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = messageLogCallbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const adminClient = createAdminClient();

  // Check if dedupe_key already exists and is already sent
  const { data: existing } = await adminClient
    .from("message_log")
    .select("id, status")
    .eq("dedupe_key", data.dedupe_key)
    .maybeSingle();

  if (existing?.status === "sent") {
    return NextResponse.json({
      ok: true,
      idempotent: true,
      message_log_id: existing.id,
      status: "sent",
    });
  }

  const nowIso = new Date().toISOString();

  const { data: savedLog, error: logError } = await adminClient
    .from("message_log")
    .upsert(
      {
        branch_id: data.branch_id ?? null,
        message_type: data.message_type,
        dedupe_key: data.dedupe_key,
        recipient_email: data.recipient_email,
        subject: data.subject,
        status: data.status,
        error_message: data.status === "failed" ? (data.error_message ?? "Send failed") : null,
        attendance_id: data.attendance_id ?? null,
        timetable_id: data.timetable_id ?? null,
        sent_at: data.status === "sent" ? nowIso : null,
      },
      { onConflict: "dedupe_key" },
    )
    .select("id, status")
    .single();

  if (logError) {
    return NextResponse.json({ error: logError.message }, { status: 500 });
  }

  // Only mark attendance.alert_sent = true after a confirmed successful email send
  if (
    data.message_type === "absence_alert" &&
    data.status === "sent" &&
    data.attendance_id
  ) {
    const { error: attError } = await adminClient
      .from("attendance")
      .update({
        alert_sent: true,
        alert_sent_at: nowIso,
      })
      .eq("id", data.attendance_id);

    if (attError) {
      return NextResponse.json(
        {
          error: `Logged message but failed to update attendance.alert_sent: ${attError.message}`,
        },
        { status: 500 },
      );
    }
  }

  return NextResponse.json({
    ok: true,
    idempotent: false,
    message_log_id: savedLog.id,
    status: savedLog.status,
  });
}
