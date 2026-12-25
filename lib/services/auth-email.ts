import "server-only"

import nodemailer from "nodemailer"

type PasswordResetEmail = {
  email: string
  name: string
  url: string
}

type MailSettings = {
  host: string
  port: number
  user: string
  password: string
  from: string
  secure: boolean
}

export class AuthEmailConfigurationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "AuthEmailConfigurationError"
  }
}

function getMailSettings(): MailSettings {
  const host = process.env.SMTP_HOST
  const portString = process.env.SMTP_PORT
  const user = process.env.SMTP_USER
  const password = process.env.SMTP_PASSWORD
  const from = process.env.SMTP_FROM
  const port = Number(portString)

  if (
    !host ||
    !portString ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535 ||
    !user ||
    !password ||
    !from
  ) {
    throw new AuthEmailConfigurationError(
      "Password recovery email is not configured. Set valid SMTP settings."
    )
  }

  return {
    host,
    port,
    user,
    password,
    from,
    secure: process.env.SMTP_SECURE === "true" || port === 465,
  }
}

export function assertPasswordResetEmailConfigured() {
  getMailSettings()
}

export async function sendPasswordResetEmail({
  email,
  name,
  url,
}: PasswordResetEmail) {
  const settings = getMailSettings()
  const resetUrl = new URL(url)

  if (process.env.NODE_ENV === "production" && resetUrl.protocol !== "https:") {
    throw new AuthEmailConfigurationError(
      "Password reset links must use HTTPS in production."
    )
  }

  const transporter = nodemailer.createTransport({
    host: settings.host,
    port: settings.port,
    secure: settings.secure,
    auth: { user: settings.user, pass: settings.password },
  })

  await transporter.sendMail({
    from: settings.from,
    to: email,
    subject: "Reset your school management account password",
    text: `Hello ${name},\n\nUse this one-time link to reset your password. It expires in one hour:\n${resetUrl.toString()}\n\nIf you did not request this, you can ignore this email.`,
  })
}
