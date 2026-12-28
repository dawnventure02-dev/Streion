/** Turns a short message into plain text and simple HTML. Pure, so the wording can be tested. */
export type Message = {
  subject: string;
  /** Paragraphs, in order. */
  lines: string[];
  action?: { label: string; url: string };
  /** Small print under the button. */
  footnote?: string;
};

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function renderEmail(m: Message): { text: string; html: string } {
  const text = [...m.lines, m.action ? `${m.action.label}: ${m.action.url}` : "", m.footnote ?? "", "Streion"].filter(Boolean).join("\n\n");
  const p = (s: string, style = "margin:0 0 16px;font-size:16px;line-height:26px;color:#13203b") => `<p style="${style}">${escape(s)}</p>`;
  const html = `<!doctype html><html lang="en-IN"><body style="margin:0;background:#f6f9fc;font-family:Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:22px"><tr><td style="padding:32px">
<p style="margin:0 0 24px;font-size:20px;font-weight:bold;color:#13203b">Streion</p>
<h1 style="margin:0 0 16px;font-size:24px;line-height:30px;color:#13203b">${escape(m.subject)}</h1>
${m.lines.map((l) => p(l)).join("\n")}
${m.action ? `<p style="margin:24px 0"><a href="${escape(m.action.url)}" style="display:inline-block;background:#13203b;color:#ffffff;text-decoration:none;font-weight:bold;border-radius:999px;padding:14px 26px">${escape(m.action.label)}</a></p>` : ""}
${m.footnote ? p(m.footnote, "margin:0;font-size:13px;line-height:20px;color:#4a5874") : ""}
</td></tr></table></td></tr></table></body></html>`;
  return { text, html };
}
