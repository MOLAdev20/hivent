import { and, eq, isNull } from "drizzle-orm";
import { events, ticketTypes } from "../../../database/schema";

export default defineEventHandler(async (event) => {
  const organizerId = event.context.user?.id ?? 1;
  const eventId = Number(getRouterParam(event, "id"));

  if (!eventId || Number.isNaN(eventId)) {
    throw createError({
      statusCode: 400,
      statusMessage: "ID acara tidak valid.",
    });
  }

  const [eventData] = await db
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

  if (!eventData) {
    throw createError({
      statusCode: 404,
      statusMessage: "Acara tidak ditemukan.",
    });
  }

  const tickets = await db
    .select()
    .from(ticketTypes)
    .where(eq(ticketTypes.eventId, eventId));

  const totalQuota = tickets.reduce((sum, t) => sum + t.quota, 0);

  return {
    ...eventData,
    tickets: tickets.map((t) => ({
      ...t,
      sold: 0, // Nanti dihubungkan ke tabel order_items setelah modul transaksi dibuat
    })),
    summary: {
      ticketsSold: 0,
      totalQuota,
      grossRevenue: 0,
    },
  };
});
