import { and, desc, eq } from "drizzle-orm";
import { events, orders, tickets, ticketTypes } from "../../database/schema";

export default defineEventHandler(async (event) => {
  const organizerId = event.context.user?.id;
  if (!organizerId) {
    throw createError({ statusCode: 401, statusMessage: "Sesi tidak valid." });
  }

  const query = getQuery(event);
  const eventIdFilter = query.eventId ? Number(query.eventId) : null;

  const conditions = [eq(events.userId, organizerId)];
  if (eventIdFilter && !Number.isNaN(eventIdFilter)) {
    conditions.push(eq(tickets.eventId, eventIdFilter));
  }

  return await db
    .select({
      id: tickets.id,
      ticketCode: tickets.ticketCode,
      attendeeName: tickets.attendeeName,
      status: tickets.status,
      checkedInAt: tickets.checkedInAt,
      createdAt: tickets.createdAt,
      orderCode: orders.orderCode,
      customerEmail: orders.customerEmail,
      customerPhone: orders.customerPhone,
      ticketTypeName: ticketTypes.name,
      eventId: events.id,
      eventTitle: events.title,
    })
    .from(tickets)
    .innerJoin(events, eq(tickets.eventId, events.id))
    .innerJoin(ticketTypes, eq(tickets.ticketTypeId, ticketTypes.id))
    .innerJoin(orders, eq(tickets.orderId, orders.id))
    .where(and(...conditions))
    .orderBy(desc(tickets.createdAt));
});
