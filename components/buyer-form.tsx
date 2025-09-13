"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { X, AlertCircle } from "lucide-react"

interface BuyerFormProps {
  buyer?: any
  isEditing?: boolean
}

export default function BuyerForm({ buyer, isEditing = false }: BuyerFormProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [preferredAreas, setPreferredAreas] = useState<string[]>(buyer?.preferred_areas || [])
  const [newArea, setNewArea] = useState("")

  const [formData, setFormData] = useState({
    first_name: buyer?.first_name || "",
    last_name: buyer?.last_name || "",
    email: buyer?.email || "",
    phone: buyer?.phone || "",
    street_address: buyer?.street_address || "",
    city: buyer?.city || "",
    state: buyer?.state || "",
    zip_code: buyer?.zip_code || "",
    country: buyer?.country || "US",
    budget_min: buyer?.budget_min || "",
    budget_max: buyer?.budget_max || "",
    preferred_bedrooms: buyer?.preferred_bedrooms || "",
    preferred_bathrooms: buyer?.preferred_bathrooms || "",
    preferred_square_footage: buyer?.preferred_square_footage || "",
    preferred_lot_size: buyer?.preferred_lot_size || "",
    timeline: buyer?.timeline || "",
    status: buyer?.status || "active",
    notes: buyer?.notes || "",
    source: buyer?.source || "",
    agent_assigned: buyer?.agent_assigned || "",
    priority: buyer?.priority || "medium",
  })

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }))
    }
  }

  const addPreferredArea = () => {
    if (newArea.trim() && !preferredAreas.includes(newArea.trim()) && preferredAreas.length < 20) {
      setPreferredAreas([...preferredAreas, newArea.trim()])
      setNewArea("")
    }
  }

  const removePreferredArea = (area: string) => {
    setPreferredAreas(preferredAreas.filter((a) => a !== area))
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    // Required fields
    if (!formData.first_name.trim()) newErrors.first_name = "First name is required"
    if (!formData.last_name.trim()) newErrors.last_name = "Last name is required"
    if (!formData.email.trim()) newErrors.email = "Email is required"

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (formData.email && !emailRegex.test(formData.email)) {
      newErrors.email = "Invalid email format"
    }

    // Budget validation
    const budgetMin = formData.budget_min ? Number.parseInt(formData.budget_min) : null
    const budgetMax = formData.budget_max ? Number.parseInt(formData.budget_max) : null

    if (budgetMin && budgetMax && budgetMin > budgetMax) {
      newErrors.budget_max = "Maximum budget must be greater than minimum budget"
    }

    // Length validations
    if (formData.first_name.length > 50) newErrors.first_name = "First name must be less than 50 characters"
    if (formData.last_name.length > 50) newErrors.last_name = "Last name must be less than 50 characters"
    if (formData.email.length > 255) newErrors.email = "Email must be less than 255 characters"
    if (formData.notes.length > 2000) newErrors.notes = "Notes must be less than 2000 characters"

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    setIsLoading(true)

    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      setErrors({ general: "You must be logged in to perform this action" })
      setIsLoading(false)
      return
    }

    try {
      // Prepare data for submission
      const submitData = {
        ...formData,
        user_id: user.id,
        preferred_areas: preferredAreas,
        budget_min: formData.budget_min ? Number.parseInt(formData.budget_min) : null,
        budget_max: formData.budget_max ? Number.parseInt(formData.budget_max) : null,
        preferred_bedrooms: formData.preferred_bedrooms ? Number.parseInt(formData.preferred_bedrooms) : null,
        preferred_bathrooms: formData.preferred_bathrooms ? Number.parseFloat(formData.preferred_bathrooms) : null,
        preferred_square_footage: formData.preferred_square_footage
          ? Number.parseInt(formData.preferred_square_footage)
          : null,
        preferred_lot_size: formData.preferred_lot_size ? Number.parseFloat(formData.preferred_lot_size) : null,
      }

      let result
      if (isEditing && buyer) {
        result = await supabase.from("buyers").update(submitData).eq("id", buyer.id).eq("user_id", user.id)
      } else {
        result = await supabase.from("buyers").insert([submitData])
      }

      if (result.error) {
        if (result.error.message.includes("duplicate key")) {
          setErrors({ email: "A buyer with this email already exists" })
        } else {
          setErrors({ general: result.error.message || "An error occurred while saving the buyer" })
        }
        return
      }

      router.push("/buyers")
      router.refresh()
    } catch (error: any) {
      setErrors({ general: error.message || "An error occurred while saving the buyer" })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {errors.general && (
        <Alert className="border-red-200 bg-red-50">
          <AlertCircle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">{errors.general}</AlertDescription>
        </Alert>
      )}

      {/* Contact Information */}
      <Card>
        <CardHeader>
          <CardTitle>Contact Information</CardTitle>
          <CardDescription>Basic contact details for the buyer</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="first_name">First Name *</Label>
              <Input
                id="first_name"
                value={formData.first_name}
                onChange={(e) => handleInputChange("first_name", e.target.value)}
                className={errors.first_name ? "border-red-500" : ""}
                maxLength={50}
                required
              />
              {errors.first_name && <p className="text-sm text-red-600">{errors.first_name}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="last_name">Last Name *</Label>
              <Input
                id="last_name"
                value={formData.last_name}
                onChange={(e) => handleInputChange("last_name", e.target.value)}
                className={errors.last_name ? "border-red-500" : ""}
                maxLength={50}
                required
              />
              {errors.last_name && <p className="text-sm text-red-600">{errors.last_name}</p>}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email *</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => handleInputChange("email", e.target.value)}
              className={errors.email ? "border-red-500" : ""}
              maxLength={255}
              required
            />
            {errors.email && <p className="text-sm text-red-600">{errors.email}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Phone</Label>
            <Input
              id="phone"
              type="tel"
              value={formData.phone}
              onChange={(e) => handleInputChange("phone", e.target.value)}
              maxLength={20}
            />
          </div>
        </CardContent>
      </Card>

      {/* Address Information */}
      <Card>
        <CardHeader>
          <CardTitle>Address Information</CardTitle>
          <CardDescription>Current address of the buyer</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="street_address">Street Address</Label>
            <Input
              id="street_address"
              value={formData.street_address}
              onChange={(e) => handleInputChange("street_address", e.target.value)}
              maxLength={255}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="city">City</Label>
              <Input
                id="city"
                value={formData.city}
                onChange={(e) => handleInputChange("city", e.target.value)}
                maxLength={100}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="state">State</Label>
              <Input
                id="state"
                value={formData.state}
                onChange={(e) => handleInputChange("state", e.target.value)}
                maxLength={50}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="zip_code">ZIP Code</Label>
              <Input
                id="zip_code"
                value={formData.zip_code}
                onChange={(e) => handleInputChange("zip_code", e.target.value)}
                maxLength={20}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="country">Country</Label>
              <Input
                id="country"
                value={formData.country}
                onChange={(e) => handleInputChange("country", e.target.value)}
                maxLength={50}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Buyer Preferences */}
      <Card>
        <CardHeader>
          <CardTitle>Buyer Preferences</CardTitle>
          <CardDescription>Property preferences and requirements</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="budget_min">Minimum Budget</Label>
              <Input
                id="budget_min"
                type="number"
                value={formData.budget_min}
                onChange={(e) => handleInputChange("budget_min", e.target.value)}
                min="0"
                max="100000000"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="budget_max">Maximum Budget</Label>
              <Input
                id="budget_max"
                type="number"
                value={formData.budget_max}
                onChange={(e) => handleInputChange("budget_max", e.target.value)}
                className={errors.budget_max ? "border-red-500" : ""}
                min="0"
                max="100000000"
              />
              {errors.budget_max && <p className="text-sm text-red-600">{errors.budget_max}</p>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="preferred_bedrooms">Preferred Bedrooms</Label>
              <Input
                id="preferred_bedrooms"
                type="number"
                value={formData.preferred_bedrooms}
                onChange={(e) => handleInputChange("preferred_bedrooms", e.target.value)}
                min="0"
                max="20"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="preferred_bathrooms">Preferred Bathrooms</Label>
              <Input
                id="preferred_bathrooms"
                type="number"
                step="0.5"
                value={formData.preferred_bathrooms}
                onChange={(e) => handleInputChange("preferred_bathrooms", e.target.value)}
                min="0"
                max="20"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="preferred_square_footage">Square Footage</Label>
              <Input
                id="preferred_square_footage"
                type="number"
                value={formData.preferred_square_footage}
                onChange={(e) => handleInputChange("preferred_square_footage", e.target.value)}
                min="0"
                max="50000"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="preferred_lot_size">Lot Size (acres)</Label>
              <Input
                id="preferred_lot_size"
                type="number"
                step="0.01"
                value={formData.preferred_lot_size}
                onChange={(e) => handleInputChange("preferred_lot_size", e.target.value)}
                min="0"
                max="1000"
              />
            </div>
          </div>

          {/* Preferred Areas */}
          <div className="space-y-2">
            <Label>Preferred Areas/Neighborhoods</Label>
            <div className="flex space-x-2">
              <Input
                value={newArea}
                onChange={(e) => setNewArea(e.target.value)}
                placeholder="Add preferred area"
                maxLength={100}
                onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), addPreferredArea())}
              />
              <Button type="button" onClick={addPreferredArea} disabled={preferredAreas.length >= 20}>
                Add
              </Button>
            </div>
            {preferredAreas.length >= 20 && (
              <p className="text-sm text-yellow-600">Maximum 20 preferred areas allowed</p>
            )}
            {preferredAreas.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {preferredAreas.map((area) => (
                  <Badge key={area} variant="secondary" className="flex items-center space-x-1">
                    <span>{area}</span>
                    <button
                      type="button"
                      onClick={() => removePreferredArea(area)}
                      className="ml-1 hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Status and Timeline */}
      <Card>
        <CardHeader>
          <CardTitle>Status and Timeline</CardTitle>
          <CardDescription>Current status and buying timeline</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select value={formData.status} onValueChange={(value) => handleInputChange("status", value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                  <SelectItem value="paused">Paused</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="priority">Priority</Label>
              <Select value={formData.priority} onValueChange={(value) => handleInputChange("priority", value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="timeline">Timeline</Label>
            <Select value={formData.timeline} onValueChange={(value) => handleInputChange("timeline", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select timeline" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="immediate">Immediate</SelectItem>
                <SelectItem value="3_months">3 Months</SelectItem>
                <SelectItem value="6_months">6 Months</SelectItem>
                <SelectItem value="1_year">1 Year</SelectItem>
                <SelectItem value="flexible">Flexible</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Additional Information */}
      <Card>
        <CardHeader>
          <CardTitle>Additional Information</CardTitle>
          <CardDescription>Notes and other details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="source">Source</Label>
            <Input
              id="source"
              value={formData.source}
              onChange={(e) => handleInputChange("source", e.target.value)}
              placeholder="How did they find you?"
              maxLength={100}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="agent_assigned">Agent Assigned</Label>
            <Input
              id="agent_assigned"
              value={formData.agent_assigned}
              onChange={(e) => handleInputChange("agent_assigned", e.target.value)}
              maxLength={100}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => handleInputChange("notes", e.target.value)}
              rows={4}
              placeholder="Additional notes about the buyer..."
              className={errors.notes ? "border-red-500" : ""}
              maxLength={2000}
            />
            {errors.notes && <p className="text-sm text-red-600">{errors.notes}</p>}
            <p className="text-sm text-muted-foreground">{formData.notes.length}/2000 characters</p>
          </div>
        </CardContent>
      </Card>

      {/* Submit Button */}
      <div className="flex justify-end space-x-4">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Saving..." : isEditing ? "Update Buyer" : "Create Buyer"}
        </Button>
      </div>
    </form>
  )
}
