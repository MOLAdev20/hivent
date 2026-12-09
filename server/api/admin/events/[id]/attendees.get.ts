import { desc, eq } from "drizzle-orm";
import { orders, tickets, ticketTypes } from "../../../../database/schema";

export default defineEventHandler(async (event) => {
  const eventId = Number(getRouterParam(event, "id"));
  if (!eventId || Number.isNaN(eventId)) {
    throw createError({
      statusCode: 400,
      statusMessage: "ID acara tidak valid.",
    });
  }

  const rows = await db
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
      ticketTypeId: tickets.ticketTypeId,
      ticketTypeName: ticketTypes.name,
      ticketPrice: ticketTypes.price,
    })
    .from(tickets)
    .innerJoin(ticketTypes, eq(tickets.ticketTypeId, ticketTypes.id))
    .innerJoin(orders, eq(tickets.orderId, orders.id))
    .where(eq(tickets.eventId, eventId))
    .orderBy(desc(tickets.createdAt));

  const summary = {
    totalTickets: rows.length,
    checkedInCount: rows.filter((r) => r.status === "used").length,
    validCount: rows.filter((r) => r.status === "valid").length,
  };

  return {
    summary,
    attendees: rows,
  };
});
