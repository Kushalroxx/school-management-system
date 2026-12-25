import "server-only"

type PasswordResetEmail = {
  email: string
  name: string
  url: string
}

export class AuthEmailConfigurationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "AuthEmailConfigurationError"
  }
}

export function assertPasswordResetEmailConfigured(): void {
  throw new AuthEmailConfigurationError(
    "Password recovery email is not configured for Cloudflare Workers yet. Replace this stub with an HTTP email provider (e.g., Resend, Brevo, or Postmark) or Cloudflare Email Workers."
  )
}

export async function sendPasswordResetEmail(
  payload: PasswordResetEmail
): Promise<void> {
  void payload
  assertPasswordResetEmailConfigured()
}
