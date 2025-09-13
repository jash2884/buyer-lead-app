import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { Users, UserPlus, TrendingUp, Clock, FileText } from "lucide-react"

export default async function DashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  // Get buyer statistics
  const { data: buyers, error } = await supabase
    .from("buyers")
    .select("id, status, created_at, priority")
    .eq("user_id", user.id)

  if (error) {
    console.error("Error fetching buyers:", error)
  }

  const totalBuyers = buyers?.length || 0
  const activeBuyers = buyers?.filter((b) => b.status === "active").length || 0
  const highPriorityBuyers = buyers?.filter((b) => b.priority === "high").length || 0
  const recentBuyers =
    buyers?.filter((b) => {
      const createdAt = new Date(b.created_at)
      const weekAgo = new Date()
      weekAgo.setDate(weekAgo.getDate() - 7)
      return createdAt > weekAgo
    }).length || 0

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
            <span className="text-sm text-muted-foreground">
              Welcome, {user.user_metadata?.first_name || user.email}
            </span>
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
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground">Manage your buyer leads and track your progress</p>
          </div>
          <Button asChild>
            <Link href="/buyers/new">
              <UserPlus className="mr-2 h-4 w-4" />
              Add New Buyer
            </Link>
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Buyers</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalBuyers}</div>
              <p className="text-xs text-muted-foreground">All registered buyers</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Buyers</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{activeBuyers}</div>
              <p className="text-xs text-muted-foreground">Currently looking</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">High Priority</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{highPriorityBuyers}</div>
              <p className="text-xs text-muted-foreground">Need immediate attention</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">New This Week</CardTitle>
              <UserPlus className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{recentBuyers}</div>
              <p className="text-xs text-muted-foreground">Added in last 7 days</p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Common tasks to manage your buyer leads</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button asChild className="w-full justify-start">
                <Link href="/buyers/new">
                  <UserPlus className="mr-2 h-4 w-4" />
                  Add New Buyer
                </Link>
              </Button>
              <Button asChild variant="outline" className="w-full justify-start bg-transparent">
                <Link href="/buyers">
                  <Users className="mr-2 h-4 w-4" />
                  View All Buyers
                </Link>
              </Button>
              <Button asChild variant="outline" className="w-full justify-start bg-transparent">
                <Link href="/buyers?status=active">
                  <TrendingUp className="mr-2 h-4 w-4" />
                  Active Buyers Only
                </Link>
              </Button>
              <Button asChild variant="outline" className="w-full justify-start bg-transparent">
                <Link href="/buyers/import-export">
                  <FileText className="mr-2 h-4 w-4" />
                  Import/Export Data
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Latest updates to your buyer leads</CardDescription>
            </CardHeader>
            <CardContent>
              {buyers && buyers.length > 0 ? (
                <div className="space-y-4">
                  {buyers.slice(0, 5).map((buyer) => (
                    <div key={buyer.id} className="flex items-center space-x-4">
                      <div className="w-2 h-2 bg-primary rounded-full" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">Buyer #{buyer.id.slice(0, 8)}</p>
                        <p className="text-xs text-muted-foreground">
                          Status: {buyer.status} • Priority: {buyer.priority}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No buyers yet. Add your first buyer to get started!</p>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
