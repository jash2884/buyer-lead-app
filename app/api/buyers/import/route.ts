import { createClient } from "@/lib/supabase/server"
import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get("file") as File

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    if (!file.name.endsWith(".csv")) {
      return NextResponse.json({ error: "File must be a CSV" }, { status: 400 })
    }

    const csvText = await file.text()
    const lines = csvText.split("\n").filter((line) => line.trim())

    if (lines.length < 2) {
      return NextResponse.json({ error: "CSV must contain at least a header and one data row" }, { status: 400 })
    }

    // Parse CSV
    const parseCsvLine = (line: string): string[] => {
      const result: string[] = []
      let current = ""
      let inQuotes = false

      for (let i = 0; i < line.length; i++) {
        const char = line[i]
        const nextChar = line[i + 1]

        if (char === '"') {
          if (inQuotes && nextChar === '"') {
            current += '"'
            i++ // Skip next quote
          } else {
            inQuotes = !inQuotes
          }
        } else if (char === "," && !inQuotes) {
          result.push(current.trim())
          current = ""
        } else {
          current += char
        }
      }

      result.push(current.trim())
      return result
    }

    const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, "_"))
    const dataRows = lines.slice(1).map(parseCsvLine)

    // Map CSV headers to database fields
    const fieldMapping: Record<string, string> = {
      first_name: "first_name",
      "first name": "first_name",
      firstname: "first_name",
      last_name: "last_name",
      "last name": "last_name",
      lastname: "last_name",
      email: "email",
      "email address": "email",
      phone: "phone",
      "phone number": "phone",
      street_address: "street_address",
      "street address": "street_address",
      address: "street_address",
      city: "city",
      state: "state",
      zip_code: "zip_code",
      "zip code": "zip_code",
      zip: "zip_code",
      postal_code: "zip_code",
      country: "country",
      budget_min: "budget_min",
      "budget min": "budget_min",
      "minimum budget": "budget_min",
      budget_max: "budget_max",
      "budget max": "budget_max",
      "maximum budget": "budget_max",
      preferred_bedrooms: "preferred_bedrooms",
      "preferred bedrooms": "preferred_bedrooms",
      bedrooms: "preferred_bedrooms",
      preferred_bathrooms: "preferred_bathrooms",
      "preferred bathrooms": "preferred_bathrooms",
      bathrooms: "preferred_bathrooms",
      preferred_square_footage: "preferred_square_footage",
      "preferred square footage": "preferred_square_footage",
      "square footage": "preferred_square_footage",
      preferred_lot_size: "preferred_lot_size",
      "preferred lot size": "preferred_lot_size",
      "lot size": "preferred_lot_size",
      preferred_areas: "preferred_areas",
      "preferred areas": "preferred_areas",
      areas: "preferred_areas",
      timeline: "timeline",
      status: "status",
      priority: "priority",
      source: "source",
      agent_assigned: "agent_assigned",
      "agent assigned": "agent_assigned",
      agent: "agent_assigned",
      notes: "notes",
    }

    const buyersToInsert = []
    const errors = []

    for (let i = 0; i < dataRows.length; i++) {
      const row = dataRows[i]
      const buyer: any = {
        user_id: user.id,
        status: "active",
        priority: "medium",
        country: "US",
      }

      // Map CSV data to buyer fields
      headers.forEach((header, index) => {
        const dbField = fieldMapping[header]
        if (dbField && row[index]) {
          const value = row[index].trim()

          // Handle special field types
          if (dbField === "preferred_areas") {
            buyer[dbField] = value
              .split(";")
              .map((area) => area.trim())
              .filter(Boolean)
          } else if (["budget_min", "budget_max", "preferred_bedrooms", "preferred_square_footage"].includes(dbField)) {
            const numValue = Number.parseInt(value)
            if (!Number.isNaN(numValue)) {
              buyer[dbField] = numValue
            }
          } else if (["preferred_bathrooms", "preferred_lot_size"].includes(dbField)) {
            const numValue = Number.parseFloat(value)
            if (!Number.isNaN(numValue)) {
              buyer[dbField] = numValue
            }
          } else {
            buyer[dbField] = value
          }
        }
      })

      // Validate required fields
      if (!buyer.first_name || !buyer.last_name || !buyer.email) {
        errors.push(`Row ${i + 2}: Missing required fields (first_name, last_name, email)`)
        continue
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(buyer.email)) {
        errors.push(`Row ${i + 2}: Invalid email format`)
        continue
      }

      buyersToInsert.push(buyer)
    }

    if (errors.length > 0 && buyersToInsert.length === 0) {
      return NextResponse.json({ error: "No valid rows to import", details: errors }, { status: 400 })
    }

    // Insert buyers into database
    let insertedCount = 0
    if (buyersToInsert.length > 0) {
      const { data, error } = await supabase.from("buyers").insert(buyersToInsert)

      if (error) {
        return NextResponse.json({ error: "Failed to import buyers", details: error.message }, { status: 500 })
      }

      insertedCount = buyersToInsert.length
    }

    return NextResponse.json({
      success: true,
      imported: insertedCount,
      errors: errors.length > 0 ? errors : undefined,
    })
  } catch (error) {
    console.error("Import error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
