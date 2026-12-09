import { desc, eq } from "drizzle-orm";
import {
  events,
  orders,
  tickets,
  ticketTypes,
  users,
} from "../../../../database/schema";

export default defineEventHandler(async (event) => {
  const userId = Number(getRouterParam(event, "id"));
  if (!userId || Number.isNaN(userId)) {
    throw createError({
      statusCode: 400,
      statusMessage: "ID peserta tidak valid.",
    });
  }

  const [user] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      role: users.role,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user) {
    throw createError({
      statusCode: 404,
      statusMessage: "Akun peserta tidak ditemukan.",
    });
  }

  // Ambil seluruh tiket milik peserta beserta detail acara dan status pembayaran
  const userTickets = await db
    .select({
      ticketId: tickets.id,
      ticketCode: tickets.ticketCode,
      attendeeName: tickets.attendeeName,
      ticketStatus: tickets.status,
      checkedInAt: tickets.checkedInAt,
      ticketTypeName: ticketTypes.name,
      ticketPrice: ticketTypes.price,
      orderCode: orders.orderCode,
      escrowStatus: orders.escrowStatus,
      eventId: events.id,
      eventTitle: events.title,
      eventBanner: events.bannerUrl,
      eventCategory: events.category,
      eventStart: events.startDatetime,
      eventEnd: events.endDatetime,
      locationType: events.locationType,
      venueName: events.venueName,
      city: events.city,
      eventStatus: events.status,
    })
    .from(tickets)
    .innerJoin(events, eq(tickets.eventId, events.id))
    .innerJoin(ticketTypes, eq(tickets.ticketTypeId, ticketTypes.id))
    .innerJoin(orders, eq(tickets.orderId, orders.id))
    .where(eq(tickets.userId, userId))
    .orderBy(desc(events.startDatetime));

  // Kelompokkan per acara agar tampil rapi dan bisa diklik menuju /admin/events/[id]
  const eventsMap = new Map<
    number,
    {
      eventId: number;
      title: string;
      bannerUrl: string | null;
      category: string;
      startDatetime: Date;
      endDatetime: Date;
      locationType: "offline" | "online";
      venueName: string | null;
      city: string | null;
      status: "draft" | "published" | "completed" | "cancelled";
      tickets: Array<{
        ticketId: number;
        ticketCode: string;
        attendeeName: string;
        ticketTypeName: string;
        ticketStatus: "valid" | "used" | "cancelled";
        checkedInAt: Date | null;
        orderCode: string;
        escrowStatus: string;
      }>;
    }
  >();

  for (const row of userTickets) {
    if (!eventsMap.has(row.eventId)) {
      eventsMap.set(row.eventId, {
        eventId: row.eventId,
        title: row.eventTitle,
        bannerUrl: row.eventBanner,
        category: row.eventCategory,
        startDatetime: row.eventStart,
        endDatetime: row.eventEnd,
        locationType: row.locationType,
        venueName: row.venueName,
        city: row.city,
        status: row.eventStatus,
        tickets: [],
      });
    }

    eventsMap.get(row.eventId)!.tickets.push({
      ticketId: row.ticketId,
      ticketCode: row.ticketCode,
      attendeeName: row.attendeeName,
      ticketTypeName: row.ticketTypeName,
      ticketStatus: row.ticketStatus,
      checkedInAt: row.checkedInAt,
      orderCode: row.orderCode,
      escrowStatus: row.escrowStatus,
    });
  }

  return {
    user,
    summary: {
      eventsCount: eventsMap.size,
      totalTickets: userTickets.length,
      checkedInCount: userTickets.filter((t) => t.ticketStatus === "used")
        .length,
    },
    joinedEvents: Array.from(eventsMap.values()),
  };
});
