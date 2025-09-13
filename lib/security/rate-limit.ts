// Simple in-memory rate limiting (in production, use Redis or similar)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>()

export function rateLimit(identifier: string, limit = 10, windowMs = 60000): boolean {
  const now = Date.now()
  const key = identifier

  const record = rateLimitMap.get(key)

  if (!record || now > record.resetTime) {
    rateLimitMap.set(key, { count: 1, resetTime: now + windowMs })
    return true
  }

  if (record.count >= limit) {
    return false
  }

  record.count++
  return true
}

export function getRateLimitStatus(identifier: string): { remaining: number; resetTime: number } {
  const record = rateLimitMap.get(identifier)
  if (!record || Date.now() > record.resetTime) {
    return { remaining: 10, resetTime: Date.now() + 60000 }
  }
  return { remaining: Math.max(0, 10 - record.count), resetTime: record.resetTime }
}
