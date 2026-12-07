import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { events, ticketTypes, users } from "../database/schema";

export default defineEventHandler(async () => {
  // 1. Ambil semua event berstatus 'published' & urutkan dari jadwal terdekat
  const publishedEvents = await db
    .select({
      id: events.id,
      title: events.title,
      slug: events.slug,
      bannerUrl: events.bannerUrl,
      category: events.category,
      startDatetime: events.startDatetime,
      locationType: events.locationType,
      venueName: events.venueName,
      city: events.city,
      organizerName: users.name,
    })
    .from(events)
    .leftJoin(users, eq(events.userId, users.id))
    .where(and(eq(events.status, "published"), isNull(events.deletedAt)))
    .orderBy(asc(events.startDatetime));

  if (publishedEvents.length === 0) {
    return [];
  }

  // 2. Ambil data tiket untuk menghitung harga termurah & total kuota per event
  const eventIds = publishedEvents.map((e) => e.id);
  const tickets = await db
    .select({
      eventId: ticketTypes.eventId,
      price: ticketTypes.price,
      quota: ticketTypes.quota,
    })
    .from(ticketTypes)
    .where(inArray(ticketTypes.eventId, eventIds));

  const ticketStats = new Map<
    number,
    { minPrice: number; totalQuota: number }
  >();

  for (const t of tickets) {
    const priceNum = Number(t.price || 0);
    const current = ticketStats.get(t.eventId);
    if (!current) {
      ticketStats.set(t.eventId, { minPrice: priceNum, totalQuota: t.quota });
    } else {
      ticketStats.set(t.eventId, {
        minPrice: Math.min(current.minPrice, priceNum),
        totalQuota: current.totalQuota + t.quota,
      });
    }
  }

  return publishedEvents.map((item) => {
    const stats = ticketStats.get(item.id) ?? { minPrice: 0, totalQuota: 0 };
    return {
      ...item,
      startingPrice: stats.minPrice,
      totalQuota: stats.totalQuota,
    };
  });
});
