import { and, eq, isNull, sql } from "drizzle-orm";
import {
  events,
  orderItems,
  orders,
  organizerProfiles,
  ticketTypes,
  users,
} from "../../../database/schema";

export default defineEventHandler(async (event) => {
  const eventId = Number(getRouterParam(event, "id"));
  if (!eventId || Number.isNaN(eventId)) {
    throw createError({
      statusCode: 400,
      statusMessage: "ID acara tidak valid.",
    });
  }

  const [ev] = await db
    .select({
      id: events.id,
      title: events.title,
      slug: events.slug,
      bannerUrl: events.bannerUrl,
      category: events.category,
      description: events.description,
      contactInfo: events.contactInfo,
      startDatetime: events.startDatetime,
      endDatetime: events.endDatetime,
      locationType: events.locationType,
      venueName: events.venueName,
      address: events.address,
      city: events.city,
      mapsUrl: events.mapsUrl,
      status: events.status,
      createdAt: events.createdAt,
      organizerName: users.name,
      organizerEmail: users.email,
      brandName: organizerProfiles.brandName,
      contactPhone: organizerProfiles.contactPhone,
    })
    .from(events)
    .innerJoin(users, eq(events.userId, users.id))
    .leftJoin(organizerProfiles, eq(organizerProfiles.userId, users.id))
    .where(and(eq(events.id, eventId), isNull(events.deletedAt)))
    .limit(1);

  if (!ev) {
    throw createError({
      statusCode: 404,
      statusMessage: "Acara tidak ditemukan.",
    });
  }

  const tickets = await db
    .select()
    .from(ticketTypes)
    .where(eq(ticketTypes.eventId, eventId));

  const soldRows = await db
    .select({
      ticketTypeId: orderItems.ticketTypeId,
      soldQty: sql<number>`COALESCE(SUM(${orderItems.quantity}), 0)`,
    })
    .from(orderItems)
    .innerJoin(orders, eq(orderItems.orderId, orders.id))
    .where(and(eq(orders.eventId, eventId), eq(orders.paymentStatus, "paid")))
    .groupBy(orderItems.ticketTypeId);

  const soldMap = new Map(
    soldRows.map((r) => [r.ticketTypeId, Number(r.soldQty || 0)]),
  );

  const paidOrders = await db
    .select({
      totalAmount: orders.totalAmount,
      escrowStatus: orders.escrowStatus,
    })
    .from(orders)
    .where(and(eq(orders.eventId, eventId), eq(orders.paymentStatus, "paid")));

  const totalRevenue = paidOrders
    .filter((o) => o.escrowStatus !== "refunded")
    .reduce((s, o) => s + Number(o.totalAmount || 0), 0);

  const heldEscrow = paidOrders
    .filter((o) => o.escrowStatus === "held")
    .reduce((s, o) => s + Number(o.totalAmount || 0), 0);

  const ticketsWithSold = tickets.map((t) => ({
    ...t,
    sold: soldMap.get(t.id) ?? 0,
  }));

  const totalQuota = ticketsWithSold.reduce((s, t) => s + t.quota, 0);
  const ticketsSold = ticketsWithSold.reduce((s, t) => s + t.sold, 0);

  return {
    ...ev,
    organizerDisplay: ev.brandName || ev.organizerName,
    tickets: ticketsWithSold,
    summary: {
      ticketsSold,
      totalQuota,
      totalRevenue,
      heldEscrow,
    },
  };
});
