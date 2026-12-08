import { desc, eq } from "drizzle-orm";
import { events, orders, tickets, ticketTypes } from "../../database/schema";

export default defineEventHandler(async (event) => {
  const currentUser = event.context.user;
  if (!currentUser?.id) {
    throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
  }

  return await db
    .select({
      id: tickets.id,
      ticketCode: tickets.ticketCode,
      attendeeName: tickets.attendeeName,
      status: tickets.status,
      orderCode: orders.orderCode,
      escrowStatus: orders.escrowStatus,
      ticketTypeName: ticketTypes.name,
      eventTitle: events.title,
      eventStart: events.startDatetime,
      eventEnd: events.endDatetime,
      locationType: events.locationType,
      venueName: events.venueName,
      city: events.city,
    })
    .from(tickets)
    .innerJoin(events, eq(tickets.eventId, events.id))
    .innerJoin(ticketTypes, eq(tickets.ticketTypeId, ticketTypes.id))
    .innerJoin(orders, eq(tickets.orderId, orders.id))
    .where(eq(tickets.userId, currentUser.id))
    .orderBy(desc(tickets.createdAt));
});
