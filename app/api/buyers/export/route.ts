import { createClient } from "@/lib/supabase/server"
import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Fetch all buyers for the user
    const { data: buyers, error } = await supabase
      .from("buyers")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })

    if (error) {
      return NextResponse.json({ error: "Failed to fetch buyers" }, { status: 500 })
    }

    // Convert to CSV format
    const csvHeaders = [
      "First Name",
      "Last Name",
      "Email",
      "Phone",
      "Street Address",
      "City",
      "State",
      "ZIP Code",
      "Country",
      "Budget Min",
      "Budget Max",
      "Preferred Bedrooms",
      "Preferred Bathrooms",
      "Preferred Square Footage",
      "Preferred Lot Size",
      "Preferred Areas",
      "Timeline",
      "Status",
      "Priority",
      "Source",
      "Agent Assigned",
      "Notes",
      "Created At",
      "Updated At",
    ]

    const csvRows = buyers?.map((buyer) => [
      buyer.first_name || "",
      buyer.last_name || "",
      buyer.email || "",
      buyer.phone || "",
      buyer.street_address || "",
      buyer.city || "",
      buyer.state || "",
      buyer.zip_code || "",
      buyer.country || "",
      buyer.budget_min || "",
      buyer.budget_max || "",
      buyer.preferred_bedrooms || "",
      buyer.preferred_bathrooms || "",
      buyer.preferred_square_footage || "",
      buyer.preferred_lot_size || "",
      buyer.preferred_areas ? buyer.preferred_areas.join("; ") : "",
      buyer.timeline || "",
      buyer.status || "",
      buyer.priority || "",
      buyer.source || "",
      buyer.agent_assigned || "",
      buyer.notes || "",
      buyer.created_at || "",
      buyer.updated_at || "",
    ])

    // Escape CSV values that contain commas, quotes, or newlines
    const escapeCsvValue = (value: string) => {
      if (value.includes(",") || value.includes('"') || value.includes("\n")) {
        return `"${value.replace(/"/g, '""')}"`
      }
      return value
    }

    const csvContent = [
      csvHeaders.join(","),
      ...(csvRows?.map((row) => row.map((cell) => escapeCsvValue(String(cell))).join(",")) || []),
    ].join("\n")

    // Return CSV file
    return new NextResponse(csvContent, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="buyers-export-${new Date().toISOString().split("T")[0]}.csv"`,
      },
    })
  } catch (error) {
    console.error("Export error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
