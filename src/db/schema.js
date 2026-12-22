import { relations } from "drizzle-orm";
import {
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

/**
 * Mirrors the Kinde roles in src/lib/roles.js ("tenant" / "landlord").
 * "admin" is reserved for staff managing any property; it is never
 * self-served from the onboarding flow.
 */
export const userRoleEnum = pgEnum("user_role", ["tenant", "landlord", "admin"]);

export const propertyStatusEnum = pgEnum("property_status", ["vacant", "occupied"]);

export const viewingStatusEnum = pgEnum("viewing_status", [
  "pending",
  "confirmed",
  "cancelled",
]);

export const communicationChannelEnum = pgEnum("communication_channel", [
  "whatsapp",
  "email",
  "sms",
]);

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /**
     * Identity model: the Kinde subject id is NEVER stored in this DB.
     * On login the app upserts by `email` (verified by Kinde in the
     * session) and discards the Kinde subject after the lookup, so a
     * database leak cannot be correlated back to Kinde identities.
     * `id` here is an app-generated UUID with no external meaning.
     */
    email: varchar("email", { length: 320 }).notNull(),
    givenName: varchar("given_name", { length: 120 }),
    familyName: varchar("family_name", { length: 120 }),
    pictureUrl: text("picture_url"),
    /** WhatsApp number for landlords — tenants contact them via wa.me. */
    whatsappPhone: varchar("whatsapp_phone", { length: 40 }),
    role: userRoleEnum("role").notNull().default("tenant"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("users_email_unique").on(table.email),
    index("users_role_idx").on(table.role),
  ],
);

export const properties = pgTable(
  "properties",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    landlordId: uuid("landlord_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /**
     * Public URL slug, e.g. "villa" — the segment used by /tenant/[slug].
     */
    slug: varchar("slug", { length: 120 }).notNull(),
    name: varchar("name", { length: 200 }).notNull(),
    address: varchar("address", { length: 255 }).notNull(),
    city: varchar("city", { length: 120 }).notNull(),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    /** Free-form display type: Villa | Loft | House | Apartment | Townhouse */
    type: varchar("type", { length: 50 }).notNull(),
    /** Monthly rent in whole USD, e.g. 5400. */
    monthlyRent: integer("monthly_rent").notNull(),
    beds: integer("beds").notNull().default(0),
    /** Fractional baths exist (2.5), so this is not an integer. */
    baths: doublePrecision("baths").notNull().default(0),
    sqft: integer("sqft"),
    /** Security deposit in whole USD; null until the landlord sets one. */
    depositAmount: integer("deposit_amount"),
    /** First date the home can be occupied; null means available now. */
    availableFrom: date("available_from"),
    pets: boolean("pets").notNull().default(false),
    furnished: boolean("furnished").notNull().default(false),
    featured: boolean("featured").notNull().default(false),
    status: propertyStatusEnum("status").notNull().default("vacant"),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("properties_slug_unique").on(table.slug),
    index("properties_landlord_idx").on(table.landlordId),
    index("properties_status_featured_idx").on(table.status, table.featured),
    index("properties_city_idx").on(table.city),
    index("properties_type_idx").on(table.type),
    index("properties_monthly_rent_idx").on(table.monthlyRent),
  ],
);

export const propertyImages = pgTable(
  "property_images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    altText: varchar("alt_text", { length: 200 }),
    /** 0-based display order; position 0 is the cover image. */
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("property_images_property_position_unique").on(
      table.propertyId,
      table.position,
    ),
    index("property_images_property_idx").on(table.propertyId),
  ],
);

export const amenities = pgTable(
  "amenities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 120 }).notNull(),
    slug: varchar("slug", { length: 120 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("amenities_name_unique").on(table.name),
    uniqueIndex("amenities_slug_unique").on(table.slug),
  ],
);

export const propertyAmenities = pgTable(
  "property_amenities",
  {
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    amenityId: uuid("amenity_id")
      .notNull()
      .references(() => amenities.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.propertyId, table.amenityId] }),
    index("property_amenities_amenity_idx").on(table.amenityId),
  ],
);

/**
 * A user's saved homes, via /api/shortlist (anonymous visitors keep a
 * localStorage-only list in useShortlist.js until they sign in).
 */
export const shortlists = pgTable(
  "shortlists",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("shortlists_user_property_unique").on(table.userId, table.propertyId),
    index("shortlists_user_idx").on(table.userId),
    index("shortlists_property_idx").on(table.propertyId),
  ],
);

/**
 * One viewing request. The tenant picks a date + time slot; the landlord
 * then confirms or cancels (see ViewingForm.js). `tenantId` is nullable
 * because the current form also accepts signed-out requests — the
 * contact fields are then the only record of who asked. `reference`
 * matches the "NST-…" code shown to the tenant in the UI.
 */
export const viewings = pgTable(
  "viewings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    tenantId: uuid("tenant_id").references(() => users.id, { onDelete: "set null" }),
    reference: varchar("reference", { length: 40 }).notNull(),
    contactName: varchar("contact_name", { length: 160 }).notNull(),
    contactEmail: varchar("contact_email", { length: 320 }).notNull(),
    contactPhone: varchar("contact_phone", { length: 40 }),
    requestedDate: date("requested_date").notNull(),
    /** Display slot from the form, e.g. "10:00 AM". */
    requestedTime: varchar("requested_time", { length: 20 }).notNull(),
    message: text("message"),
    status: viewingStatusEnum("status").notNull().default("pending"),
    /** WhatsApp is the default/main communication channel for viewings. */
    communicationChannel: communicationChannelEnum("communication_channel")
      .notNull()
      .default("whatsapp"),
    /** Set when the landlord confirms/cancels. */
    respondedAt: timestamp("responded_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("viewings_reference_unique").on(table.reference),
    index("viewings_property_status_idx").on(table.propertyId, table.status),
    index("viewings_tenant_idx").on(table.tenantId),
    index("viewings_requested_date_idx").on(table.requestedDate),
  ],
);

// ---------------------------------------------------------------------------
// Relations (for drizzle's relational query API: db.query.properties.findMany)
// ---------------------------------------------------------------------------

export const usersRelations = relations(users, ({ many }) => ({
  properties: many(properties),
  shortlists: many(shortlists),
  viewings: many(viewings),
}));

export const propertiesRelations = relations(properties, ({ one, many }) => ({
  landlord: one(users, { fields: [properties.landlordId], references: [users.id] }),
  images: many(propertyImages),
  amenities: many(propertyAmenities),
  shortlists: many(shortlists),
  viewings: many(viewings),
}));

export const propertyImagesRelations = relations(propertyImages, ({ one }) => ({
  property: one(properties, {
    fields: [propertyImages.propertyId],
    references: [properties.id],
  }),
}));

export const amenitiesRelations = relations(amenities, ({ many }) => ({
  properties: many(propertyAmenities),
}));

export const propertyAmenitiesRelations = relations(propertyAmenities, ({ one }) => ({
  property: one(properties, {
    fields: [propertyAmenities.propertyId],
    references: [properties.id],
  }),
  amenity: one(amenities, {
    fields: [propertyAmenities.amenityId],
    references: [amenities.id],
  }),
}));

export const shortlistsRelations = relations(shortlists, ({ one }) => ({
  user: one(users, { fields: [shortlists.userId], references: [users.id] }),
  property: one(properties, {
    fields: [shortlists.propertyId],
    references: [properties.id],
  }),
}));

export const viewingsRelations = relations(viewings, ({ one }) => ({
  property: one(properties, {
    fields: [viewings.propertyId],
    references: [properties.id],
  }),
  tenant: one(users, { fields: [viewings.tenantId], references: [users.id] }),
}));
