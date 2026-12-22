import "server-only";

export interface AbsenceAlertPayload {
  attendance_id: string;
  dedupe_key: string;
  branch_id: string;
  branch_name: string;
  batch_id: string;
  batch_name: string;
  student_id: string;
  student_name: string;
  date: string;
  parent_name: string;
  parent_email: string;
}

export interface TriggerResult {
  triggered: boolean;
  status?: number;
  error?: string;
}

/**
 * Sends a signed absence alert webhook to n8n.
 * Does NOT mark `attendance.alert_sent = true`; n8n calls back
 * `/api/automation/message-log` ONLY after SMTP delivery succeeds.
 */
export async function triggerAbsenceAlertWebhook(
  payload: AbsenceAlertPayload,
): Promise<TriggerResult> {
  const webhookUrl = process.env.N8N_ABSENCE_WEBHOOK_URL;
  const secret = process.env.N8N_WEBHOOK_SECRET;

  if (!webhookUrl || !secret) {
    return {
      triggered: false,
      error: "N8N_ABSENCE_WEBHOOK_URL or N8N_WEBHOOK_SECRET is not configured.",
    };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-webhook-secret": secret,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
      cache: "no-store",
    });

    clearTimeout(timeout);

    if (!response.ok) {
      return {
        triggered: false,
        status: response.status,
        error: `n8n webhook responded with HTTP ${response.status}`,
      };
    }

    return { triggered: true, status: response.status };
  } catch (err) {
    return {
      triggered: false,
      error: err instanceof Error ? err.message : "Failed to reach n8n webhook.",
    };
  }
}

/**
 * Pure helper deciding whether an absence alert webhook should be triggered.
 * Editing/re-saving an already-alerted record MUST return false.
 */
export function shouldTriggerAbsenceAlert(params: {
  status: "present" | "absent" | "late";
  alreadyAlertSent: boolean;
}): boolean {
  return params.status === "absent" && !params.alreadyAlertSent;
}
