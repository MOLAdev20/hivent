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

// Tambahkan ke server/database/schema.ts
export const orders = mysqlTable(
  "orders",
  {
    id: int("id").autoincrement().primaryKey(),
    orderCode: varchar("order_code", { length: 50 }).notNull().unique(),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "restrict",
        onUpdate: "cascade",
      }),
    eventId: int("event_id")
      .notNull()
      .references(() => events.id, {
        onDelete: "restrict",
        onUpdate: "cascade",
      }),
    customerName: varchar("customer_name", { length: 100 }).notNull(),
    customerEmail: varchar("customer_email", { length: 150 }).notNull(),
    customerPhone: varchar("customer_phone", { length: 20 }).notNull(),
    totalAmount: decimal("total_amount", { precision: 15, scale: 2 }).notNull(),
    paymentStatus: mysqlEnum("payment_status", [
      "pending",
      "paid",
      "expired",
      "failed",
    ])
      .notNull()
      .default("pending"),
    escrowStatus: mysqlEnum("escrow_status", [
      "none",
      "held",
      "released",
      "refunded",
    ])
      .notNull()
      .default("none"),
    snapToken: varchar("snap_token", { length: 255 }),
    snapRedirectUrl: text("snap_redirect_url"),
    paymentMethod: varchar("payment_method", { length: 50 }),
    paidAt: datetime("paid_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => [
    index("orders_user_id_idx").on(table.userId),
    index("orders_event_id_idx").on(table.eventId),
    index("orders_status_idx").on(table.paymentStatus),
  ],
);

export const orderItems = mysqlTable(
  "order_items",
  {
    id: int("id").autoincrement().primaryKey(),
    orderId: int("order_id")
      .notNull()
      .references(() => orders.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
    ticketTypeId: int("ticket_type_id")
      .notNull()
      .references(() => ticketTypes.id, {
        onDelete: "restrict",
        onUpdate: "cascade",
      }),
    quantity: int("quantity").notNull(),
    unitPrice: decimal("unit_price", { precision: 15, scale: 2 }).notNull(),
    subtotal: decimal("subtotal", { precision: 15, scale: 2 }).notNull(),
  },
  (table) => [index("order_items_order_id_idx").on(table.orderId)],
);

export const tickets = mysqlTable(
  "tickets",
  {
    id: int("id").autoincrement().primaryKey(),
    ticketCode: varchar("ticket_code", { length: 64 }).notNull().unique(),
    orderId: int("order_id")
      .notNull()
      .references(() => orders.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
    orderItemId: int("order_item_id")
      .notNull()
      .references(() => orderItems.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
    eventId: int("event_id")
      .notNull()
      .references(() => events.id, {
        onDelete: "restrict",
        onUpdate: "cascade",
      }),
    ticketTypeId: int("ticket_type_id")
      .notNull()
      .references(() => ticketTypes.id, {
        onDelete: "restrict",
        onUpdate: "cascade",
      }),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "restrict",
        onUpdate: "cascade",
      }),
    attendeeName: varchar("attendee_name", { length: 100 }).notNull(),
    status: mysqlEnum("status", ["valid", "used", "cancelled"])
      .notNull()
      .default("valid"),
    checkedInAt: datetime("checked_in_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("tickets_user_id_idx").on(table.userId),
    index("tickets_event_id_idx").on(table.eventId),
  ],
);

// Tambahkan ke server/database/schema.ts
export const organizerProfiles = mysqlTable("organizer_profiles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade", onUpdate: "cascade" }),
  brandName: varchar("brand_name", { length: 150 }).notNull(),
  contactPhone: varchar("contact_phone", { length: 30 }).notNull(),
  bio: text("bio"),
  bankName: varchar("bank_name", { length: 100 }).notNull(),
  accountNumber: varchar("account_number", { length: 50 }).notNull(),
  accountHolderName: varchar("account_holder_name", { length: 150 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const withdrawals = mysqlTable(
  "withdrawals",
  {
    id: int("id").autoincrement().primaryKey(),
    withdrawalCode: varchar("withdrawal_code", { length: 50 })
      .notNull()
      .unique(),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "restrict",
        onUpdate: "cascade",
      }),
    amount: decimal("amount", { precision: 15, scale: 2 }).notNull(),
    bankName: varchar("bank_name", { length: 100 }).notNull(),
    accountNumber: varchar("account_number", { length: 50 }).notNull(),
    accountHolderName: varchar("account_holder_name", {
      length: 150,
    }).notNull(),
    status: mysqlEnum("status", ["pending", "approved", "rejected"])
      .notNull()
      .default("pending"),
    adminNote: text("admin_note"),
    transferProofUrl: varchar("transfer_proof_url", { length: 500 }),
    processedAt: datetime("processed_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => [
    index("withdrawals_user_id_idx").on(table.userId),
    index("withdrawals_status_idx").on(table.status),
  ],
);
