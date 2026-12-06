import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { events, ticketTypes } from "../../database/schema";

export default defineEventHandler(async (event) => {
  // Ambil user_id dari session/auth context (fallback ke ID 1 saat dev)
  const organizerId = event.context.user?.id ?? 1;

  // 1. Ambil daftar event milik organizer
  const organizerEvents = await db
    .select()
    .from(events)
    .where(and(eq(events.userId, organizerId), isNull(events.deletedAt)))
    .orderBy(desc(events.createdAt));

  if (organizerEvents.length === 0) {
    return [];
  }

  // 2. Ambil seluruh ticket_types milik event-event tersebut untuk hitung kuota
  const eventIds = organizerEvents.map((e) => e.id);
  const allTickets = await db
    .select({
      eventId: ticketTypes.eventId,
      quota: ticketTypes.quota,
    })
    .from(ticketTypes)
    .where(inArray(ticketTypes.eventId, eventIds));

  // Kelompokkan total kuota per eventId
  const quotaMap = new Map<number, number>();
  for (const t of allTickets) {
    quotaMap.set(t.eventId, (quotaMap.get(t.eventId) ?? 0) + t.quota);
  }

  // 3. Gabungkan hasil untuk dikirim ke frontend
  return organizerEvents.map((item) => ({
    id: item.id,
    title: item.title,
    slug: item.slug,
    bannerUrl: item.bannerUrl,
    category: item.category,
    startDatetime: item.startDatetime,
    locationType: item.locationType,
    venueName: item.venueName,
    city: item.city,
    status: item.status,
    totalQuota: quotaMap.get(item.id) ?? 0,
    // Sementara 0 sebelum modul transaksi/order tiket dibuat
    ticketsSold: 0,
    grossRevenue: 0,
  }));
});
