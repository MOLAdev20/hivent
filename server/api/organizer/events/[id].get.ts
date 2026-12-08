import { and, eq, isNull, ne, sql } from "drizzle-orm";
import { events, tickets, ticketTypes } from "../../../database/schema";

export default defineEventHandler(async (event) => {
  const organizerId = event.context.user?.id;
  if (!organizerId) {
    throw createError({ statusCode: 401, statusMessage: "Sesi tidak valid." });
  }

  const eventId = Number(getRouterParam(event, "id"));
  if (!eventId || Number.isNaN(eventId)) {
    throw createError({
      statusCode: 400,
      statusMessage: "ID acara tidak valid.",
    });
  }

  const [eventRecord] = await db
    .select()
    .from(events)
    .where(
      and(
        eq(events.id, eventId),
        eq(events.userId, organizerId),
        isNull(events.deletedAt),
      ),
    )
    .limit(1);

  if (!eventRecord) {
    throw createError({
      statusCode: 404,
      statusMessage: "Acara tidak ditemukan.",
    });
  }

  // Ambil daftar kategori tiket
  const rawTicketTypes = await db
    .select()
    .from(ticketTypes)
    .where(eq(ticketTypes.eventId, eventId));

  // Hitung tiket terjual & sudah check-in per ticketTypeId dari tabel tickets
  const ticketStats = await db
    .select({
      ticketTypeId: tickets.ticketTypeId,
      soldCount: sql<number>`COUNT(*)`,
      checkedInCount: sql<number>`SUM(CASE WHEN ${tickets.status} = 'used' THEN 1 ELSE 0 END)`,
    })
    .from(tickets)
    .where(and(eq(tickets.eventId, eventId), ne(tickets.status, "cancelled")))
    .groupBy(tickets.ticketTypeId);

  const statsMap = new Map(
    ticketStats.map((row) => [
      row.ticketTypeId,
      {
        sold: Number(row.soldCount || 0),
        checkedIn: Number(row.checkedInCount || 0),
      },
    ]),
  );

  const formattedTickets = rawTicketTypes.map((t) => {
    const stat = statsMap.get(t.id) ?? { sold: 0, checkedIn: 0 };
    return {
      id: t.id,
      name: t.name,
      price: t.price,
      quota: t.quota,
      maxPurchase: t.maxPurchase,
      sold: stat.sold,
    };
  });

  const totalQuota = formattedTickets.reduce((sum, t) => sum + t.quota, 0);
  const ticketsSold = formattedTickets.reduce((sum, t) => sum + t.sold, 0);
  const checkedInCount = ticketStats.reduce(
    (sum, row) => sum + Number(row.checkedInCount || 0),
    0,
  );

  return {
    ...eventRecord,
    tickets: formattedTickets,
    summary: {
      ticketsSold,
      totalQuota,
      remainingQuota: Math.max(0, totalQuota - ticketsSold),
      checkedInCount,
    },
  };
});
