import assert from "node:assert/strict";
import test from "node:test";
import { shouldTriggerAbsenceAlert } from "../src/lib/n8n.ts";
import {
  buildAbsenceDedupeKey,
  buildReminderDedupeKey,
  getUpcomingClassTarget,
  getZonedParts,
  normalizeTimeHHMM,
} from "../src/lib/timezone.ts";
import {
  messageLogCallbackSchema,
  saveAttendanceSchema,
  timetableSchema,
} from "../src/lib/validators/schemas.ts";
import { verifyWebhookSecret } from "../src/lib/webhook-auth.ts";

test("shouldTriggerAbsenceAlert only fires for absent records not yet alerted", () => {
  assert.equal(
    shouldTriggerAbsenceAlert({ status: "absent", alreadyAlertSent: false }),
    true,
  );
  assert.equal(
    shouldTriggerAbsenceAlert({ status: "absent", alreadyAlertSent: true }),
    false,
  );
  assert.equal(
    shouldTriggerAbsenceAlert({ status: "present", alreadyAlertSent: false }),
    false,
  );
  assert.equal(
    shouldTriggerAbsenceAlert({ status: "late", alreadyAlertSent: false }),
    false,
  );
});

test("timezone helpers compute Asia/Karachi (+05:00) upcoming class target accurately", () => {
  // 2026-12-22T10:50:00Z is 2026-12-22 15:50 in Asia/Karachi (Tuesday)
  const instant = new Date("2026-12-22T10:50:00.000Z");
  const nowPKT = getZonedParts(instant, "Asia/Karachi");
  assert.equal(nowPKT.date, "2026-12-22");
  assert.equal(nowPKT.time, "15:50");
  assert.equal(nowPKT.dayOfWeek, 2);

  const target = getUpcomingClassTarget(instant, 10, "Asia/Karachi");
  assert.equal(target.date, "2026-12-22");
  assert.equal(target.time, "16:00");
  assert.equal(target.dayOfWeek, 2);
});

test("normalizeTimeHHMM trims seconds from Postgres time strings", () => {
  assert.equal(normalizeTimeHHMM("16:00:00"), "16:00");
  assert.equal(normalizeTimeHHMM("09:05"), "09:05");
});

test("dedupe keys are deterministic", () => {
  assert.equal(buildAbsenceDedupeKey("att-123"), "absence:att-123");
  assert.equal(
    buildReminderDedupeKey("tt-456", "2026-12-22"),
    "reminder:tt-456:2026-12-22",
  );
});

test("verifyWebhookSecret uses exact header match and rejects missing/wrong tokens", () => {
  const previous = process.env.N8N_WEBHOOK_SECRET;
  process.env.N8N_WEBHOOK_SECRET = "super-secret-token";

  try {
    const okReq = new Request("http://localhost:3000/api/automation/upcoming-classes", {
      headers: { "x-webhook-secret": "super-secret-token" },
    });
    const badReq = new Request("http://localhost:3000/api/automation/upcoming-classes", {
      headers: { "x-webhook-secret": "wrong-token" },
    });
    const missingReq = new Request("http://localhost:3000/api/automation/upcoming-classes");

    assert.equal(verifyWebhookSecret(okReq), true);
    assert.equal(verifyWebhookSecret(badReq), false);
    assert.equal(verifyWebhookSecret(missingReq), false);
  } finally {
    if (previous === undefined) delete process.env.N8N_WEBHOOK_SECRET;
    else process.env.N8N_WEBHOOK_SECRET = previous;
  }
});

test("timetableSchema rejects end_time <= start_time", () => {
  const result = timetableSchema.safeParse({
    branch_id: "11111111-1111-4111-8111-111111111101",
    batch_id: "33333333-3333-4333-8333-333333333301",
    teacher_id: "22222222-2222-4222-8222-222222222202",
    day_of_week: 1,
    start_time: "16:00",
    end_time: "15:00",
  });
  assert.equal(result.success, false);
});

test("saveAttendanceSchema and messageLogCallbackSchema validate valid payloads", () => {
  const att = saveAttendanceSchema.safeParse({
    batch_id: "33333333-3333-4333-8333-333333333301",
    date: "2026-12-22",
    records: [
      {
        student_id: "55555555-5555-4555-8555-555555555501",
        status: "absent",
        notes: "Sick leave",
      },
    ],
  });
  assert.equal(att.success, true);

  const cb = messageLogCallbackSchema.safeParse({
    message_type: "absence_alert",
    dedupe_key: "absence:77777777-7777-4777-8777-777777777701",
    recipient_email: "parent.tariq@example.com",
    subject: "Absence Alert: Zain Tariq",
    status: "sent",
    attendance_id: "77777777-7777-4777-8777-777777777701",
  });
  assert.equal(cb.success, true);
});
