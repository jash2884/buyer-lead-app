"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import ConfirmationDialog from "@/components/confirmation-dialog"
import { createClient } from "@/lib/supabase/client"
import { Trash2 } from "lucide-react"

interface DeleteBuyerButtonProps {
  buyerId: string
  buyerName: string
}

export default function DeleteBuyerButton({ buyerId, buyerName }: DeleteBuyerButtonProps) {
  const router = useRouter()
  const [showDialog, setShowDialog] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    setIsDeleting(true)

    try {
      const supabase = createClient()
      const { error } = await supabase.from("buyers").delete().eq("id", buyerId)

      if (error) {
        throw error
      }

      router.push("/buyers")
      router.refresh()
    } catch (error) {
      console.error("Error deleting buyer:", error)
      alert("Failed to delete buyer. Please try again.")
    } finally {
      setIsDeleting(false)
      setShowDialog(false)
    }
  }

  return (
    <>
      <Button
        variant="outline"
        onClick={() => setShowDialog(true)}
        disabled={isDeleting}
        className="text-destructive hover:text-destructive"
      >
        <Trash2 className="mr-2 h-4 w-4" />
        Delete
      </Button>

      <ConfirmationDialog
        open={showDialog}
        onOpenChange={setShowDialog}
        title="Delete Buyer"
        description={`Are you sure you want to delete ${buyerName}? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        variant="destructive"
        onConfirm={handleDelete}
      />
    </>
  )
}
