import { z } from "zod";

export const TIME_SLOTS = ["10:00 AM", "11:30 AM", "1:00 PM", "2:30 PM", "4:00 PM", "5:30 PM"];

const optionalDate = z
  .union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD"), z.null(), z.undefined()])
  .transform((v) => v ?? null);

export const propertySchema = z.object({
  name: z.string().trim().min(1).max(200),
  address: z.string().trim().min(1).max(255),
  city: z.string().trim().min(1).max(120),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  type: z.string().trim().min(1).max(50),
  monthlyRent: z.coerce.number().int().positive().max(1_000_000),
  beds: z.coerce.number().int().min(0).max(50).default(0),
  baths: z.coerce.number().min(0).max(50).default(0),
  sqft: z.coerce.number().int().min(0).max(10_000_000).nullish().transform((v) => v ?? null),
  depositAmount: z.coerce.number().int().min(0).max(10_000_000).nullish().transform((v) => v ?? null),
  availableFrom: optionalDate,
  pets: z.boolean().default(false),
  furnished: z.boolean().default(false),
  featured: z.boolean().default(false),
  status: z.enum(["vacant", "occupied"]).default("vacant"),
  description: z.string().max(10000).nullish().transform((v) => v ?? null),
  images: z.array(z.string().trim().min(1).max(4000)).max(12).default([]),
  amenities: z.array(z.string().trim().min(1).max(120)).max(30).default([]),
});

// Partial variant for PATCH: every field optional, refinements handled in route.
export const propertyPatchSchema = propertySchema.partial();

export const viewingCreateSchema = z.object({
  propertySlug: z.string().trim().min(1).max(120),
  name: z.string().trim().min(1).max(160),
  email: z.string().trim().email().max(320),
  phone: z.string().trim().max(40).nullish().transform((v) => v || null),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD")
    .refine((v) => {
      const picked = new Date(`${v}T12:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return picked >= today;
    }, "Date cannot be in the past"),
  time: z.enum(TIME_SLOTS),
  message: z.string().max(5000).nullish().transform((v) => v || null),
});

export const viewingStatusSchema = z.object({
  status: z.enum(["pending", "confirmed", "cancelled"]),
});

export const shortlistAddSchema = z.object({
  slug: z.string().trim().min(1).max(120).optional(),
  slugs: z.array(z.string().trim().min(1).max(120)).max(100).optional(),
}).refine((v) => Boolean(v.slug || v.slugs?.length), "Provide slug or slugs");

export const shortlistRemoveSchema = z.object({
  slug: z.string().trim().min(1).max(120),
});
