import nodemailer from "nodemailer";
import { env } from "../env";

type MailInput = {
  to: string;
  subject: string;
  text: string;
  html?: string;
};

/**
 * Sin SMTP configurado no se inventa un envio: se registra el contenido en el
 * log del servidor para que el administrador pueda completar la recuperacion.
 */
export async function sendMail(input: MailInput): Promise<boolean> {
  if (!env.SMTP_HOST) {
    console.log(`[mail:dev] Para: ${input.to} | ${input.subject}\n${input.text}`);
    return false;
  }

  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth:
      env.SMTP_USER && env.SMTP_PASS
        ? { user: env.SMTP_USER, pass: env.SMTP_PASS }
        : undefined,
  });

  await transporter.sendMail({
    from: env.SMTP_FROM,
    to: input.to,
    subject: input.subject,
    text: input.text,
    html: input.html,
  });
  return true;
}
