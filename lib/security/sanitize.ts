// Input sanitization utilities
export function sanitizeString(input: string | null | undefined): string | null {
  if (!input || typeof input !== "string") return null

  // Remove potentially dangerous characters and trim
  return input
    .replace(/[<>]/g, "") // Remove HTML brackets
    .replace(/javascript:/gi, "") // Remove javascript: protocol
    .replace(/on\w+=/gi, "") // Remove event handlers
    .trim()
    .substring(0, 1000) // Limit length
}

export function sanitizeEmail(email: string | null | undefined): string | null {
  if (!email || typeof email !== "string") return null

  const sanitized = email.toLowerCase().trim()
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

  return emailRegex.test(sanitized) ? sanitized : null
}

export function sanitizePhone(phone: string | null | undefined): string | null {
  if (!phone || typeof phone !== "string") return null

  // Remove all non-digit characters except +, -, (, ), and spaces
  return phone
    .replace(/[^\d+\-() ]/g, "")
    .trim()
    .substring(0, 20)
}

export function sanitizeNumber(value: any): number | null {
  if (value === null || value === undefined || value === "") return null

  const num = Number(value)
  return isNaN(num) ? null : num
}
