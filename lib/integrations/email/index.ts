import nodemailer from "nodemailer"

import { env } from "@/lib/config/env"

export interface Email {
  para: string
  assunto: string
  texto: string
  html?: string
}

/**
 * Envio de e-mail. Local/teste: SMTP (Mailpit, `localhost:1025`). Produção: Resend (API HTTP) quando
 * `RESEND_API_KEY` existe. Sem nenhum dos dois, apenas registra o aviso (nunca o conteúdo).
 */
export async function enviarEmail(email: Email): Promise<void> {
  const { RESEND_API_KEY, SMTP_HOST, SMTP_PORT, EMAIL_FROM } = env()

  if (RESEND_API_KEY) {
    const resposta = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(10_000),
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: EMAIL_FROM, to: [email.para], subject: email.assunto, text: email.texto, html: email.html }),
    })
    if (!resposta.ok) throw new Error(`Resend respondeu ${resposta.status}`)
    return
  }

  if (SMTP_HOST) {
    const transporte = nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: false,
      ignoreTLS: true,
      connectionTimeout: 5_000,
      greetingTimeout: 5_000,
      socketTimeout: 10_000,
    })
    await transporte.sendMail({ from: EMAIL_FROM, to: email.para, subject: email.assunto, text: email.texto, html: email.html })
    return
  }

  console.warn("Nenhum provedor de e-mail configurado (SMTP_HOST ou RESEND_API_KEY); e-mail não enviado.")
}
