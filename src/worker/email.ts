export interface BrevoConfig {
  apiKey?: string;
  senderEmail?: string;
  senderName?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function isBrevoConfigured(cfg: BrevoConfig): boolean {
  return Boolean(
    cfg.apiKey &&
      cfg.apiKey.trim().length > 0 &&
      cfg.senderEmail &&
      cfg.senderEmail.trim().length > 0
  );
}

export async function sendPasswordResetEmailViaBrevo(
  cfg: BrevoConfig,
  params: {
    toEmail: string;
    displayName: string;
    resetCode: string;
    ttlMinutes: number;
  }
): Promise<{ ok: true } | { ok: false; status: 502 | 503; error: string }> {
  const apiKey = cfg.apiKey?.trim();
  const senderEmail = cfg.senderEmail?.trim();
  const senderName = cfg.senderName?.trim() || "Sprachwerk";

  if (!apiKey || !senderEmail) {
    return {
      ok: false,
      status: 503,
      error: "Password reset email is not configured on the server.",
    };
  }

  const safeName = escapeHtml(params.displayName || "Learner");
  const safeCode = escapeHtml(params.resetCode);

  const htmlContent = `
    <div style="font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #0f172a; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="margin: 0 0 12px; font-size: 18px; color: #0f172a;">Sprachwerk Password Reset</h2>
      <p style="margin: 0 0 12px; font-size: 14px; line-height: 1.5;">Hallo ${safeName},</p>
      <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.5;">Use this 6-digit code to reset your Sprachwerk password. It expires in ${params.ttlMinutes} minutes.</p>
      <div style="margin: 0 0 18px; padding: 12px 16px; background: #f1f5f9; border-radius: 6px; text-align: center; font-family: 'JetBrains Mono', monospace; font-size: 24px; font-weight: 700; letter-spacing: 6px; color: #166534;">
        ${safeCode}
      </div>
      <p style="margin: 0; font-size: 12px; color: #64748b; line-height: 1.5;">If you did not request a password reset, you can safely ignore this email.</p>
    </div>
  `.trim();

  const textContent = [
    `Hallo ${params.displayName || "Learner"},`,
    "",
    `Your Sprachwerk password reset code is: ${params.resetCode}`,
    `This code expires in ${params.ttlMinutes} minutes.`,
    "",
    "If you did not request a password reset, you can safely ignore this email.",
  ].join("\n");

  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email: params.toEmail, name: params.displayName || params.toEmail }],
        subject: "Sprachwerk — Your Password Reset Code",
        htmlContent,
        textContent,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error("Brevo email send failed:", res.status, errText.slice(0, 200));
      return {
        ok: false,
        status: 502,
        error: "Could not send reset email right now. Please try again later.",
      };
    }

    return { ok: true };
  } catch (err) {
    console.error("Brevo email network error:", err instanceof Error ? err.message : String(err));
    return {
      ok: false,
      status: 502,
      error: "Could not send reset email right now. Please try again later.",
    };
  }
}
