# n8n Setup Guide — Academy LMS

This folder contains two ready-to-import n8n workflows with **no hardcoded secrets**:

1. `absence-alert.workflow.json` — Receives a signed `POST` webhook from the LMS when attendance is saved as `absent`, emails the parent once, and confirms delivery back to `/api/automation/message-log`.
2. `class-reminder.workflow.json` — Runs every minute (`* * * * *`) in timezone `Asia/Karachi`, queries `GET /api/automation/upcoming-classes` for classes starting in 10 minutes, emails teacher (`To`) and enrolled students (`Bcc`) once per class per day, and logs delivery to `/api/automation/message-log`.

---

## 1. Required n8n Environment Variables

Set these in the environment where n8n runs (e.g., Docker Compose, `.env`, or system environment):

```env
APP_URL=http://localhost:3000
N8N_WEBHOOK_SECRET=your-same-secret-as-nextjs-env-local
SMTP_FROM_EMAIL=noreply@example.com
GENERIC_TIMEZONE=Asia/Karachi
TZ=Asia/Karachi
```

> If n8n runs in Docker on Windows/macOS and Next.js runs on the host, set `APP_URL=http://host.docker.internal:3000`.

---

## 2. Configure Test SMTP Credential (No Paid Account Needed)

Use **Mailtrap Email Testing** or **Ethereal Email** for safe test emails:
1. In n8n, go to **Credentials → Add Credential → SMTP**.
2. Name it `Academy SMTP`.
3. Enter your test SMTP host, port, username, and password.
4. Select `Academy SMTP` in the **Send Parent Email** and **Send Reminder Email** nodes after importing.

---

## 3. Import & Activate Workflows

1. Open n8n UI → **Workflows → Import from File**.
2. Import `n8n/absence-alert.workflow.json` and select your `Academy SMTP` credential.
3. Import `n8n/class-reminder.workflow.json` and select your `Academy SMTP` credential.
4. Copy the **Production Webhook URL** from the `Absence Webhook` node into `.env.local` as `N8N_ABSENCE_WEBHOOK_URL`.
5. Toggle both workflows to **Active**.

---

## 4. Verification Checklist

- **Absence alert:** Mark a student `absent` and save → parent email arrives in Mailtrap → `message_log` shows `status = sent` → `attendance.alert_sent` flips to `true`.
- **No duplicate on re-save:** Edit notes on the same `absent` record and save again → no new webhook call or email.
- **Class reminder:** Create a timetable slot 10–11 minutes ahead of current `Asia/Karachi` time → within 1 minute, one email is sent to teacher + students, and subsequent cron ticks skip it due to `dedupe_key = reminder:<timetable_id>:<YYYY-MM-DD>`.
- **Auth protection:** Calling either `/api/automation/*` or the n8n webhook without the matching `x-webhook-secret` header returns `401 Unauthorized`.
