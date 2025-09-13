import { createClient } from "@/lib/supabase/server"
import { type NextRequest, NextResponse } from "next/server"
import { buyerSchema } from "@/lib/validations/buyer"
import { rateLimit } from "@/lib/security/rate-limit"
import { sanitizeString, sanitizeEmail, sanitizePhone, sanitizeNumber } from "@/lib/security/sanitize"

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Rate limiting
    const clientIP = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown"
    if (!rateLimit(`create-buyer-${user.id}-${clientIP}`, 5, 60000)) {
      return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 })
    }

    const body = await request.json()

    // Sanitize inputs
    const sanitizedData = {
      ...body,
      first_name: sanitizeString(body.first_name),
      last_name: sanitizeString(body.last_name),
      email: sanitizeEmail(body.email),
      phone: sanitizePhone(body.phone),
      street_address: sanitizeString(body.street_address),
      city: sanitizeString(body.city),
      state: sanitizeString(body.state),
      zip_code: sanitizeString(body.zip_code),
      country: sanitizeString(body.country) || "US",
      budget_min: sanitizeNumber(body.budget_min),
      budget_max: sanitizeNumber(body.budget_max),
      preferred_bedrooms: sanitizeNumber(body.preferred_bedrooms),
      preferred_bathrooms: sanitizeNumber(body.preferred_bathrooms),
      preferred_square_footage: sanitizeNumber(body.preferred_square_footage),
      preferred_lot_size: sanitizeNumber(body.preferred_lot_size),
      preferred_areas: Array.isArray(body.preferred_areas)
        ? body.preferred_areas
            .map((area: any) => sanitizeString(area))
            .filter(Boolean)
            .slice(0, 20)
        : [],
      timeline: body.timeline,
      status: body.status || "active",
      priority: body.priority || "medium",
      source: sanitizeString(body.source),
      agent_assigned: sanitizeString(body.agent_assigned),
      notes: sanitizeString(body.notes),
      user_id: user.id,
    }

    // Validate with Zod
    const validationResult = buyerSchema.safeParse(sanitizedData)
    if (!validationResult.success) {
      return NextResponse.json({ error: "Validation failed", details: validationResult.error.errors }, { status: 400 })
    }

    // Check for duplicate email for this user
    const { data: existingBuyer } = await supabase
      .from("buyers")
      .select("id")
      .eq("user_id", user.id)
      .eq("email", validationResult.data.email)
      .single()

    if (existingBuyer) {
      return NextResponse.json({ error: "A buyer with this email already exists" }, { status: 409 })
    }

    // Insert buyer
    const { data, error } = await supabase.from("buyers").insert([validationResult.data]).select().single()

    if (error) {
      console.error("Database error:", error)
      return NextResponse.json({ error: "Failed to create buyer" }, { status: 500 })
    }

    return NextResponse.json({ success: true, buyer: data }, { status: 201 })
  } catch (error) {
    console.error("API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Rate limiting
    const clientIP = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown"
    if (!rateLimit(`get-buyers-${user.id}-${clientIP}`, 30, 60000)) {
      return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 })
    }

    const { searchParams } = new URL(request.url)
    const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1"))
    const limit = Math.min(100, Math.max(1, Number.parseInt(searchParams.get("limit") || "50")))
    const offset = (page - 1) * limit

    // Build query with RLS automatically enforced
    const query = supabase
      .from("buyers")
      .select("*", { count: "exact" })
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1)

    const { data: buyers, error, count } = await query

    if (error) {
      console.error("Database error:", error)
      return NextResponse.json({ error: "Failed to fetch buyers" }, { status: 500 })
    }

    return NextResponse.json({
      buyers,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    })
  } catch (error) {
    console.error("API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
