import { createClient } from "@/lib/supabase/server"
import { type NextRequest, NextResponse } from "next/server"
import { buyerUpdateSchema } from "@/lib/validations/buyer"
import { rateLimit } from "@/lib/security/rate-limit"
import { sanitizeString, sanitizeEmail, sanitizePhone, sanitizeNumber } from "@/lib/security/sanitize"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(id)) {
      return NextResponse.json({ error: "Invalid buyer ID" }, { status: 400 })
    }

    // Rate limiting
    const clientIP = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown"
    if (!rateLimit(`get-buyer-${user.id}-${clientIP}`, 60, 60000)) {
      return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 })
    }

    // RLS will automatically ensure user can only access their own buyers
    const { data: buyer, error } = await supabase
      .from("buyers")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single()

    if (error || !buyer) {
      return NextResponse.json({ error: "Buyer not found" }, { status: 404 })
    }

    return NextResponse.json({ buyer })
  } catch (error) {
    console.error("API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(id)) {
      return NextResponse.json({ error: "Invalid buyer ID" }, { status: 400 })
    }

    // Rate limiting
    const clientIP = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown"
    if (!rateLimit(`update-buyer-${user.id}-${clientIP}`, 10, 60000)) {
      return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 })
    }

    const body = await request.json()

    // Sanitize inputs
    const sanitizedData = {
      ...body,
      id,
      first_name: sanitizeString(body.first_name),
      last_name: sanitizeString(body.last_name),
      email: sanitizeEmail(body.email),
      phone: sanitizePhone(body.phone),
      street_address: sanitizeString(body.street_address),
      city: sanitizeString(body.city),
      state: sanitizeString(body.state),
      zip_code: sanitizeString(body.zip_code),
      country: sanitizeString(body.country),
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
        : body.preferred_areas,
      timeline: body.timeline,
      status: body.status,
      priority: body.priority,
      source: sanitizeString(body.source),
      agent_assigned: sanitizeString(body.agent_assigned),
      notes: sanitizeString(body.notes),
    }

    // Validate with Zod
    const validationResult = buyerUpdateSchema.safeParse(sanitizedData)
    if (!validationResult.success) {
      return NextResponse.json({ error: "Validation failed", details: validationResult.error.errors }, { status: 400 })
    }

    // Check if buyer exists and belongs to user
    const { data: existingBuyer } = await supabase
      .from("buyers")
      .select("id, email")
      .eq("id", id)
      .eq("user_id", user.id)
      .single()

    if (!existingBuyer) {
      return NextResponse.json({ error: "Buyer not found" }, { status: 404 })
    }

    // Check for duplicate email (excluding current buyer)
    if (validationResult.data.email && validationResult.data.email !== existingBuyer.email) {
      const { data: duplicateBuyer } = await supabase
        .from("buyers")
        .select("id")
        .eq("user_id", user.id)
        .eq("email", validationResult.data.email)
        .neq("id", id)
        .single()

      if (duplicateBuyer) {
        return NextResponse.json({ error: "A buyer with this email already exists" }, { status: 409 })
      }
    }

    // Remove id from update data
    const { id: _, ...updateData } = validationResult.data

    // Update buyer (RLS ensures user can only update their own buyers)
    const { data, error } = await supabase
      .from("buyers")
      .update(updateData)
      .eq("id", id)
      .eq("user_id", user.id)
      .select()
      .single()

    if (error) {
      console.error("Database error:", error)
      return NextResponse.json({ error: "Failed to update buyer" }, { status: 500 })
    }

    return NextResponse.json({ success: true, buyer: data })
  } catch (error) {
    console.error("API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(id)) {
      return NextResponse.json({ error: "Invalid buyer ID" }, { status: 400 })
    }

    // Rate limiting
    const clientIP = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown"
    if (!rateLimit(`delete-buyer-${user.id}-${clientIP}`, 5, 60000)) {
      return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 })
    }

    // Delete buyer (RLS ensures user can only delete their own buyers)
    const { error } = await supabase.from("buyers").delete().eq("id", id).eq("user_id", user.id)

    if (error) {
      console.error("Database error:", error)
      return NextResponse.json({ error: "Failed to delete buyer" }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
