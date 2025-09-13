import { createClient } from "@/lib/supabase/server"
import { redirect, notFound } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { ArrowLeft, Users, Edit, Mail, Phone, MapPin, DollarSign, Home, Calendar, User, FileText } from "lucide-react"
import DeleteBuyerButton from "@/components/delete-buyer-button"

export default async function BuyerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  const { id } = await params

  // Fetch buyer details
  const { data: buyer, error } = await supabase.from("buyers").select("*").eq("id", id).eq("user_id", user.id).single()

  if (error || !buyer) {
    notFound()
  }

  // Fetch buyer history
  const { data: history } = await supabase
    .from("buyer_history")
    .select("*")
    .eq("buyer_id", id)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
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
            <Button asChild variant="ghost">
              <Link href="/buyers">All Buyers</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 container py-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center space-x-4 mb-8">
            <Button asChild variant="ghost" size="sm">
              <Link href="/buyers">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Buyers
              </Link>
            </Button>
          </div>

          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                {buyer.first_name} {buyer.last_name}
              </h1>
              <p className="text-muted-foreground">Buyer Details</p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Badge className={getStatusColor(buyer.status)}>{buyer.status}</Badge>
                <Badge className={getPriorityColor(buyer.priority)}>{buyer.priority}</Badge>
              </div>
              <div className="flex items-center space-x-2">
                <Button asChild>
                  <Link href={`/buyers/${buyer.id}/edit`}>
                    <Edit className="mr-2 h-4 w-4" />
                    Edit Buyer
                  </Link>
                </Button>
                <DeleteBuyerButton buyerId={buyer.id} buyerName={`${buyer.first_name} ${buyer.last_name}`} />
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Main Information */}
            <div className="lg:col-span-2 space-y-6">
              {/* Contact Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <User className="h-5 w-5" />
                    <span>Contact Information</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="flex items-center space-x-3">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">Email</p>
                        <p className="text-sm text-muted-foreground">{buyer.email}</p>
                      </div>
                    </div>
                    {buyer.phone && (
                      <div className="flex items-center space-x-3">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium">Phone</p>
                          <p className="text-sm text-muted-foreground">{buyer.phone}</p>
                        </div>
                      </div>
                    )}
                  </div>
                  {(buyer.street_address || buyer.city || buyer.state || buyer.zip_code) && (
                    <div className="flex items-start space-x-3">
                      <MapPin className="h-4 w-4 text-muted-foreground mt-1" />
                      <div>
                        <p className="text-sm font-medium">Address</p>
                        <div className="text-sm text-muted-foreground">
                          {buyer.street_address && <p>{buyer.street_address}</p>}
                          {(buyer.city || buyer.state || buyer.zip_code) && (
                            <p>
                              {buyer.city}
                              {buyer.city && buyer.state && ", "}
                              {buyer.state} {buyer.zip_code}
                            </p>
                          )}
                          {buyer.country && buyer.country !== "US" && <p>{buyer.country}</p>}
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Property Preferences */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Home className="h-5 w-5" />
                    <span>Property Preferences</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {(buyer.budget_min || buyer.budget_max) && (
                    <div className="flex items-center space-x-3">
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">Budget Range</p>
                        <p className="text-sm text-muted-foreground">
                          {buyer.budget_min && `$${buyer.budget_min.toLocaleString()}`}
                          {buyer.budget_min && buyer.budget_max && " - "}
                          {buyer.budget_max && `$${buyer.budget_max.toLocaleString()}`}
                        </p>
                      </div>
                    </div>
                  )}
                  <div className="grid md:grid-cols-2 gap-4">
                    {buyer.preferred_bedrooms && (
                      <div>
                        <p className="text-sm font-medium">Bedrooms</p>
                        <p className="text-sm text-muted-foreground">{buyer.preferred_bedrooms}</p>
                      </div>
                    )}
                    {buyer.preferred_bathrooms && (
                      <div>
                        <p className="text-sm font-medium">Bathrooms</p>
                        <p className="text-sm text-muted-foreground">{buyer.preferred_bathrooms}</p>
                      </div>
                    )}
                    {buyer.preferred_square_footage && (
                      <div>
                        <p className="text-sm font-medium">Square Footage</p>
                        <p className="text-sm text-muted-foreground">
                          {buyer.preferred_square_footage.toLocaleString()} sq ft
                        </p>
                      </div>
                    )}
                    {buyer.preferred_lot_size && (
                      <div>
                        <p className="text-sm font-medium">Lot Size</p>
                        <p className="text-sm text-muted-foreground">{buyer.preferred_lot_size} acres</p>
                      </div>
                    )}
                  </div>
                  {buyer.preferred_areas && buyer.preferred_areas.length > 0 && (
                    <div>
                      <p className="text-sm font-medium mb-2">Preferred Areas</p>
                      <div className="flex flex-wrap gap-2">
                        {buyer.preferred_areas.map((area: string) => (
                          <Badge key={area} variant="outline">
                            {area}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Notes */}
              {buyer.notes && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <FileText className="h-5 w-5" />
                      <span>Notes</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm whitespace-pre-wrap">{buyer.notes}</p>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Status & Timeline */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Calendar className="h-5 w-5" />
                    <span>Status & Timeline</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-sm font-medium">Status</p>
                    <Badge className={getStatusColor(buyer.status)}>{buyer.status}</Badge>
                  </div>
                  <div>
                    <p className="text-sm font-medium">Priority</p>
                    <Badge className={getPriorityColor(buyer.priority)}>{buyer.priority}</Badge>
                  </div>
                  {buyer.timeline && (
                    <div>
                      <p className="text-sm font-medium">Timeline</p>
                      <p className="text-sm text-muted-foreground">{buyer.timeline.replace("_", " ")}</p>
                    </div>
                  )}
                  {buyer.source && (
                    <div>
                      <p className="text-sm font-medium">Source</p>
                      <p className="text-sm text-muted-foreground">{buyer.source}</p>
                    </div>
                  )}
                  {buyer.agent_assigned && (
                    <div>
                      <p className="text-sm font-medium">Agent Assigned</p>
                      <p className="text-sm text-muted-foreground">{buyer.agent_assigned}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Timestamps */}
              <Card>
                <CardHeader>
                  <CardTitle>Record Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div>
                    <p className="text-sm font-medium">Created</p>
                    <p className="text-sm text-muted-foreground">{formatDate(buyer.created_at)}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium">Last Updated</p>
                    <p className="text-sm text-muted-foreground">{formatDate(buyer.updated_at)}</p>
                  </div>
                </CardContent>
              </Card>

              {/* History */}
              {history && history.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Recent Activity</CardTitle>
                    <CardDescription>Latest changes to this buyer</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {history.slice(0, 5).map((entry) => (
                        <div key={entry.id} className="flex items-start space-x-3">
                          <div className="w-2 h-2 bg-primary rounded-full mt-2" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium">{entry.action.replace("_", " ")}</p>
                            {entry.field_changed && (
                              <p className="text-xs text-muted-foreground">
                                {entry.field_changed}: {entry.old_value} → {entry.new_value}
                              </p>
                            )}
                            <p className="text-xs text-muted-foreground">{formatDate(entry.created_at)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
