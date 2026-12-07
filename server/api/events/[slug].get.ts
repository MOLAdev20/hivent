import { and, eq, isNull } from "drizzle-orm";
import { events, ticketTypes, users } from "../../database/schema";

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, "slug");

  if (!slug) {
    throw createError({
      statusCode: 400,
      statusMessage: "Slug acara tidak valid.",
    });
  }

  const [eventData] = await db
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
      organizerName: users.name,
    })
    .from(events)
    .leftJoin(users, eq(events.userId, users.id))
    .where(
      and(
        eq(events.slug, slug),
        eq(events.status, "published"),
        isNull(events.deletedAt),
      ),
    )
    .limit(1);

  if (!eventData) {
    throw createError({
      statusCode: 404,
      statusMessage: "Acara tidak ditemukan atau belum dipublikasikan.",
    });
  }

  const tickets = await db
    .select({
      id: ticketTypes.id,
      name: ticketTypes.name,
      price: ticketTypes.price,
      quota: ticketTypes.quota,
      maxPurchase: ticketTypes.maxPurchase,
    })
    .from(ticketTypes)
    .where(eq(ticketTypes.eventId, eventData.id));

  return {
    ...eventData,
    tickets: tickets.map((t) => ({
      ...t,
      sold: 0, // Nanti disinkronkan dengan tabel order_items
    })),
  };
});
