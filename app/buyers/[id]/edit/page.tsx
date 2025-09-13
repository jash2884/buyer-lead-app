import { createClient } from "@/lib/supabase/server"
import { redirect, notFound } from "next/navigation"
import BuyerForm from "@/components/buyer-form"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { ArrowLeft, Users } from "lucide-react"

export default async function EditBuyerPage({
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
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center space-x-4 mb-8">
            <Button asChild variant="ghost" size="sm">
              <Link href={`/buyers/${buyer.id}`}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Buyer Details
              </Link>
            </Button>
          </div>

          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight">
              Edit {buyer.first_name} {buyer.last_name}
            </h1>
            <p className="text-muted-foreground">Update the buyer's information and preferences</p>
          </div>

          <BuyerForm buyer={buyer} isEditing={true} />
        </div>
      </main>
    </div>
  )
}
