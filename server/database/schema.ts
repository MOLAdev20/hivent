import {
  mysqlTable,
  int,
  varchar,
  mysqlEnum,
  timestamp,
  text,
  datetime,
  decimal,
  index,
} from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";
import type { EventCategory } from "../../shared/constants/event";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  email: varchar("email", { length: 150 }).notNull().unique(),
  phone: varchar("phone", { length: 20 }),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  role: mysqlEnum("role", ["ATTENDEE", "ORGANIZER", "ADMIN"])
    .default("ATTENDEE")
    .notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const events = mysqlTable(
  "events",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "restrict",
        onUpdate: "cascade",
      }),
    title: varchar("title", { length: 255 }).notNull(),
    slug: varchar("slug", { length: 255 }).notNull().unique(),
    bannerUrl: varchar("banner_url", { length: 255 }),
    category: varchar("category", { length: 50 })
      .$type<EventCategory>()
      .notNull(),
    description: text("description").notNull(),
    contactInfo: varchar("contact_info", { length: 255 }).notNull(),

    // Waktu & Lokasi
    startDatetime: datetime("start_datetime").notNull(),
    endDatetime: datetime("end_datetime").notNull(),
    locationType: mysqlEnum("location_type", ["offline", "online"])
      .notNull()
      .default("offline"),
    venueName: varchar("venue_name", { length: 255 }),
    address: text("address"),
    city: varchar("city", { length: 100 }),
    mapsUrl: text("maps_url"),

    // Status & Timestamps
    status: mysqlEnum("status", [
      "draft",
      "published",
      "completed",
      "cancelled",
    ])
      .notNull()
      .default("draft"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
    deletedAt: timestamp("deleted_at"),
  },
  (table) => [
    index("events_user_id_idx").on(table.userId),
    index("events_status_idx").on(table.status),
  ],
);

export const ticketTypes = mysqlTable(
  "ticket_types",
  {
    id: int("id").autoincrement().primaryKey(),
    eventId: int("event_id")
      .notNull()
      .references(() => events.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
    name: varchar("name", { length: 100 }).notNull(),
    price: decimal("price", { precision: 15, scale: 2 })
      .notNull()
      .default("0.00"),
    quota: int("quota").notNull(),
    maxPurchase: int("max_purchase").notNull().default(5),
    saleStart: datetime("sale_start"),
    saleEnd: datetime("sale_end"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => [index("ticket_types_event_id_idx").on(table.eventId)],
);

// Drizzle Relations (memudahkan query nested di Nuxt server API)
export const eventsRelations = relations(events, ({ one, many }) => ({
  organizer: one(users, {
    fields: [events.userId],
    references: [users.id],
  }),
  ticketTypes: many(ticketTypes),
}));

export const ticketTypesRelations = relations(ticketTypes, ({ one }) => ({
  event: one(events, {
    fields: [ticketTypes.eventId],
    references: [events.id],
  }),
}));
