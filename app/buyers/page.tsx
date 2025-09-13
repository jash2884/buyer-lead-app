import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import BuyerSearch from "@/components/buyer-search"
import Link from "next/link"
import { Users, UserPlus, Eye, Edit, Phone, Mail, FileText } from "lucide-react"

export default async function BuyersPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string
    priority?: string
    timeline?: string
    search?: string
    budget_min?: string
    budget_max?: string
    bedrooms?: string
    source?: string
  }>
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  const params = await searchParams

  // Build query based on search parameters
  let query = supabase.from("buyers").select("*").eq("user_id", user.id).order("created_at", { ascending: false })

  // Apply filters
  if (params.status) {
    query = query.eq("status", params.status)
  }

  if (params.priority) {
    query = query.eq("priority", params.priority)
  }

  if (params.timeline) {
    query = query.eq("timeline", params.timeline)
  }

  if (params.bedrooms) {
    if (params.bedrooms === "5") {
      query = query.gte("preferred_bedrooms", 5)
    } else {
      query = query.eq("preferred_bedrooms", Number.parseInt(params.bedrooms))
    }
  }

  if (params.budget_min) {
    query = query.gte("budget_min", Number.parseInt(params.budget_min))
  }

  if (params.budget_max) {
    query = query.lte("budget_max", Number.parseInt(params.budget_max))
  }

  if (params.source) {
    query = query.ilike("source", `%${params.source}%`)
  }

  if (params.search) {
    query = query.or(
      `first_name.ilike.%${params.search}%,last_name.ilike.%${params.search}%,email.ilike.%${params.search}%,phone.ilike.%${params.search}%`,
    )
  }

  const { data: buyers, error } = await query

  if (error) {
    console.error("Error fetching buyers:", error)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
      case "inactive":
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300"
      case "closed":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300"
      case "paused":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300"
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300"
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300"
      case "medium":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300"
      case "low":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300"
    }
  }

  return (
    <div className="flex flex-col min-h-svh">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 items-center justify-between">
          <div className="flex items-center space-x-2">
            <Users className="h-6 w-6 text-primary" />
            <span className="font-bold text-xl">BuyerLeads</span>
          </div>
          <div className="flex items-center space-x-4">
            <Button asChild variant="ghost">
              <Link href="/dashboard">Dashboard</Link>
            </Button>
            <form action="/auth/signout" method="post">
              <Button variant="ghost" type="submit">
                Sign Out
              </Button>
            </form>
          </div>
        </div>
      </header>

      <main className="flex-1 container py-6">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Buyer Leads</h1>
            <p className="text-muted-foreground">
              {buyers
                ? `${buyers.length} buyer${buyers.length !== 1 ? "s" : ""} found`
                : "Manage and track all your buyer leads"}
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Button asChild variant="outline">
              <Link href="/buyers/import-export">
                <FileText className="mr-2 h-4 w-4" />
                Import/Export
              </Link>
            </Button>
            <Button asChild>
              <Link href="/buyers/new">
                <UserPlus className="mr-2 h-4 w-4" />
                Add New Buyer
              </Link>
            </Button>
          </div>
        </div>

        <BuyerSearch />

        {/* Buyers List */}
        {buyers && buyers.length > 0 ? (
          <div className="grid gap-4">
            {buyers.map((buyer) => (
              <Card key={buyer.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">
                      {buyer.first_name} {buyer.last_name}
                    </CardTitle>
                    <div className="flex items-center space-x-2">
                      <Badge className={getStatusColor(buyer.status)}>{buyer.status}</Badge>
                      <Badge className={getPriorityColor(buyer.priority)}>{buyer.priority}</Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
                    <div className="flex items-center space-x-2">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{buyer.email}</span>
                    </div>
                    {buyer.phone && (
                      <div className="flex items-center space-x-2">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{buyer.phone}</span>
                      </div>
                    )}
                    {buyer.budget_min && buyer.budget_max && (
                      <div className="text-sm">
                        <span className="text-muted-foreground">Budget: </span>${buyer.budget_min.toLocaleString()} - $
                        {buyer.budget_max.toLocaleString()}
                      </div>
                    )}
                    {buyer.preferred_bedrooms && (
                      <div className="text-sm">
                        <span className="text-muted-foreground">Bedrooms: </span>
                        {buyer.preferred_bedrooms}
                      </div>
                    )}
                    {buyer.timeline && (
                      <div className="text-sm">
                        <span className="text-muted-foreground">Timeline: </span>
                        {buyer.timeline.replace("_", " ")}
                      </div>
                    )}
                    {buyer.preferred_areas && buyer.preferred_areas.length > 0 && (
                      <div className="text-sm">
                        <span className="text-muted-foreground">Areas: </span>
                        {buyer.preferred_areas.join(", ")}
                      </div>
                    )}
                  </div>

                  {buyer.notes && <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{buyer.notes}</p>}

                  <div className="flex items-center space-x-2">
                    <Button asChild size="sm">
                      <Link href={`/buyers/${buyer.id}`}>
                        <Eye className="mr-2 h-4 w-4" />
                        View Details
                      </Link>
                    </Button>
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/buyers/${buyer.id}/edit`}>
                        <Edit className="mr-2 h-4 w-4" />
                        Edit
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="text-center py-12">
              <Users className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No buyers found</h3>
              <p className="text-muted-foreground mb-4">
                {Object.values(params).some((value) => value)
                  ? "No buyers match your current search criteria. Try adjusting your filters."
                  : "Get started by adding your first buyer lead."}
              </p>
              <Button asChild>
                <Link href="/buyers/new">
                  <UserPlus className="mr-2 h-4 w-4" />
                  Add New Buyer
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  )
}
