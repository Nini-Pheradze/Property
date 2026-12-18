/**
 * ელ-ფოსტის გაგზავნა (nodemailer).
 * თუ .env-ში SMTP არ არის მითითებული, წერილი სერვერის ტერმინალში იბეჭდება -
 * ასე ლოკალურად ყველაფრის ტესტირება შეიძლება ფოსტის გარეშეც.
 */
import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env';

const smtpConfigured = Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);

export const emailMode: 'brevo' | 'smtp' | 'console' = env.brevoApiKey
  ? 'brevo'
  : smtpConfigured
    ? 'smtp'
    : 'console';

const transporter: Transporter | null =
  emailMode === 'smtp'
    ? nodemailer.createTransport({
        host: env.smtp.host,
        port: env.smtp.port,
        secure: env.smtp.port === 465,
        auth: { user: env.smtp.user, pass: env.smtp.pass },
        // დაბლოკილ პორტზე მოთხოვნა 2 წუთი არ უნდა ელოდოს
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 15_000,
      })
    : null;

/** "Property <x@gmail.com>" -> { name, email } */
function parseFrom(from: string) {
  const match = from.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  if (match) return { name: match[1] || 'Property', email: match[2] };
  return { name: 'Property', email: from.trim() };
}

async function sendWithBrevo(mail: Mail) {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': env.brevoApiKey, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: parseFrom(env.smtp.from),
      to: [{ email: mail.to }],
      subject: `${mail.subject} | Property`,
      htmlContent: renderHtml(mail),
      textContent: mail.button ? `${mail.text}\n\n${mail.button.url}` : mail.text,
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Brevo ${res.status}: ${await res.text()}`);
}

interface Mail {
  to: string;
  subject: string;
  /** მთავარი ტექსტი */
  text: string;
  /** ღილაკი წერილში */
  button?: { label: string; url: string };
}

/** მარტივი, ლამაზი HTML წერილი */
function renderHtml({ subject, text, button }: Mail): string {
  const btn = button
    ? `<p style="margin:28px 0"><a href="${button.url}" style="background:#2563eb;color:#fff;text-decoration:none;padding:12px 24px;border-radius:10px;font-weight:600;display:inline-block">${button.label}</a></p>
       <p style="color:#64748b;font-size:13px">თუ ღილაკი არ მუშაობს, გახსენი ეს ბმული:<br><a href="${button.url}" style="color:#2563eb;word-break:break-all">${button.url}</a></p>`
    : '';
  return `<!doctype html><html><body style="margin:0;background:#f5f7fa;font-family:Arial,sans-serif">
  <div style="max-width:520px;margin:32px auto;background:#fff;border-radius:16px;padding:32px;border:1px solid #e5e7eb">
    <div style="font-size:22px;font-weight:800;color:#0f172a;margin-bottom:20px">🏠 Property</div>
    <h2 style="color:#0f172a;margin:0 0 12px">${subject}</h2>
    <p style="color:#334155;line-height:1.6;white-space:pre-line">${text}</p>
    ${btn}
    <p style="color:#94a3b8;font-size:12px;margin-top:32px">თუ ეს მოქმედება შენ არ შეგისრულებია, უბრალოდ დააიგნორე ეს წერილი.</p>
  </div></body></html>`;
}

export async function sendEmail(mail: Mail): Promise<void> {
  if (emailMode === 'brevo') return sendWithBrevo(mail);
  if (!transporter) {
    console.log(
      [
        '',
        '📧 ───────── წერილი (SMTP არ არის დაყენებული) ─────────',
        `   ვის:    ${mail.to}`,
        `   თემა:   ${mail.subject}`,
        `   ${mail.text.replace(/\n/g, '\n   ')}`,
        mail.button ? `   👉 ${mail.button.url}` : '',
        '──────────────────────────────────────────────────────',
        '',
      ].join('\n'),
    );
    return;
  }

  await transporter.sendMail({
    from: env.smtp.from,
    to: mail.to,
    subject: `${mail.subject} | Property`,
    text: mail.button ? `${mail.text}\n\n${mail.button.url}` : mail.text,
    html: renderHtml(mail),
  });
}

// ---------- კონკრეტული წერილები ----------

export function sendVerificationEmail(to: string, name: string, token: string) {
  return sendEmail({
    to,
    subject: 'დაადასტურე ელ-ფოსტა',
    text: `გამარჯობა, ${name}!\nრეგისტრაციის დასასრულებლად დაადასტურე ელ-ფოსტა. ბმული მოქმედებს 24 საათი.`,
    button: { label: 'ელ-ფოსტის დადასტურება', url: `${env.clientUrl}/verify-email?token=${token}` },
  });
}

export function sendResetPasswordEmail(to: string, name: string, token: string) {
  return sendEmail({
    to,
    subject: 'პაროლის აღდგენა',
    text: `გამარჯობა, ${name}!\nმივიღეთ მოთხოვნა პაროლის შესაცვლელად. ბმული მოქმედებს 1 საათი.`,
    button: { label: 'ახალი პაროლის დაყენება', url: `${env.clientUrl}/reset-password?token=${token}` },
  });
}

export function sendTwoFactorChangedEmail(to: string, name: string, enabled: boolean) {
  return sendEmail({
    to,
    subject: enabled ? '2FA ჩაირთო' : '2FA გაითიშა',
    text: enabled
      ? `გამარჯობა, ${name}!\nშენს ანგარიშზე ჩაირთო ორფაქტორიანი ავტორიზაცია. შესვლისას დაგჭირდება კოდი Authenticator აპიდან.`
      : `გამარჯობა, ${name}!\nშენს ანგარიშზე გაითიშა ორფაქტორიანი ავტორიზაცია.`,
  });
}

export function sendInquiryEmail(
  to: string,
  recipientName: string,
  propertyTitle: string,
  from: { name: string; phone: string; email: string; message: string },
) {
  return sendEmail({
    to,
    subject: 'ახალი მოთხოვნა განცხადებაზე',
    text:
      `გამარჯობა, ${recipientName}!\nგანცხადებაზე „${propertyTitle}“ ახალი შეტყობინება მოგივიდა:\n\n` +
      `${from.message}\n\n${from.name} · ${from.phone} · ${from.email}`,
    button: { label: 'პანელში ნახვა', url: `${env.clientUrl}/dashboard/inquiries` },
  });
}

/**
 * წერილი ფონურად იგზავნება: მომხმარებელი პასუხს წერილის გაგზავნას არ ელოდება,
 * შეცდომა კი (მაგ. Gmail მიუწვდომელია) მთავარ მოქმედებას არ ჩააგდებს.
 */
export function sendSafely(send: () => Promise<void>): void {
  send().catch((err) => console.error('📧 წერილის გაგზავნა ვერ მოხერხდა:', (err as Error).message));
}
