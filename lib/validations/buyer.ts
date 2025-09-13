import { z } from "zod"

export const buyerSchema = z
  .object({
    first_name: z.string().min(1, "First name is required").max(50, "First name must be less than 50 characters"),
    last_name: z.string().min(1, "Last name is required").max(50, "Last name must be less than 50 characters"),
    email: z.string().email("Invalid email address").max(255, "Email must be less than 255 characters"),
    phone: z.string().max(20, "Phone number must be less than 20 characters").optional().nullable(),
    street_address: z.string().max(255, "Street address must be less than 255 characters").optional().nullable(),
    city: z.string().max(100, "City must be less than 100 characters").optional().nullable(),
    state: z.string().max(50, "State must be less than 50 characters").optional().nullable(),
    zip_code: z.string().max(20, "ZIP code must be less than 20 characters").optional().nullable(),
    country: z.string().max(50, "Country must be less than 50 characters").default("US"),
    budget_min: z
      .number()
      .int()
      .min(0, "Budget minimum must be positive")
      .max(100000000, "Budget too high")
      .optional()
      .nullable(),
    budget_max: z
      .number()
      .int()
      .min(0, "Budget maximum must be positive")
      .max(100000000, "Budget too high")
      .optional()
      .nullable(),
    preferred_bedrooms: z
      .number()
      .int()
      .min(0, "Bedrooms must be positive")
      .max(20, "Too many bedrooms")
      .optional()
      .nullable(),
    preferred_bathrooms: z
      .number()
      .min(0, "Bathrooms must be positive")
      .max(20, "Too many bathrooms")
      .optional()
      .nullable(),
    preferred_square_footage: z
      .number()
      .int()
      .min(0, "Square footage must be positive")
      .max(50000, "Square footage too high")
      .optional()
      .nullable(),
    preferred_lot_size: z
      .number()
      .min(0, "Lot size must be positive")
      .max(1000, "Lot size too large")
      .optional()
      .nullable(),
    preferred_areas: z
      .array(z.string().max(100, "Area name too long"))
      .max(20, "Too many preferred areas")
      .optional()
      .nullable(),
    timeline: z.enum(["immediate", "3_months", "6_months", "1_year", "flexible"]).optional().nullable(),
    status: z.enum(["active", "inactive", "closed", "paused"]).default("active"),
    priority: z.enum(["low", "medium", "high"]).default("medium"),
    source: z.string().max(100, "Source must be less than 100 characters").optional().nullable(),
    agent_assigned: z.string().max(100, "Agent name must be less than 100 characters").optional().nullable(),
    notes: z.string().max(2000, "Notes must be less than 2000 characters").optional().nullable(),
  })
  .refine(
    (data) => {
      if (data.budget_min && data.budget_max) {
        return data.budget_min <= data.budget_max
      }
      return true
    },
    {
      message: "Budget minimum must be less than or equal to budget maximum",
      path: ["budget_max"],
    },
  )

export type BuyerInput = z.infer<typeof buyerSchema>

export const buyerUpdateSchema = buyerSchema.partial().extend({
  id: z.string().uuid("Invalid buyer ID"),
})

export type BuyerUpdateInput = z.infer<typeof buyerUpdateSchema>
