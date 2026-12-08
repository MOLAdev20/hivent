import { eq } from "drizzle-orm";
import { z } from "zod";
import { events, tickets, ticketTypes } from "../../database/schema";

const checkInSchema = z.object({
  eventId: z.number().int().positive(),
  ticketCode: z.string().min(4, "Kode tiket tidak valid"),
});

export default defineEventHandler(async (event) => {
  const organizerId = event.context.user?.id;
  if (!organizerId) {
    throw createError({ statusCode: 401, statusMessage: "Sesi tidak valid." });
  }

  const body = await readBody(event);
  const parsed = checkInSchema.safeParse(body);

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage:
        parsed.error.issues[0]?.message || "Format kode tiket tidak valid.",
    });
  }

  const { eventId, ticketCode } = parsed.data;
  const normalizedCode = ticketCode.trim().toUpperCase();

  const [record] = await db
    .select({
      id: tickets.id,
      ticketCode: tickets.ticketCode,
      attendeeName: tickets.attendeeName,
      status: tickets.status,
      eventId: tickets.eventId,
      ticketTypeName: ticketTypes.name,
      eventTitle: events.title,
      ownerId: events.userId,
    })
    .from(tickets)
    .innerJoin(events, eq(tickets.eventId, events.id))
    .innerJoin(ticketTypes, eq(tickets.ticketTypeId, ticketTypes.id))
    .where(eq(tickets.ticketCode, normalizedCode))
    .limit(1);

  if (!record || record.ownerId !== organizerId) {
    throw createError({
      statusCode: 404,
      statusMessage: `Tiket "${normalizedCode}" tidak ditemukan.`,
    });
  }

  if (record.eventId !== eventId) {
    throw createError({
      statusCode: 400,
      statusMessage: `Tiket ini terdaftar untuk acara "${record.eventTitle}", bukan acara ini.`,
    });
  }

  if (record.status === "used") {
    throw createError({
      statusCode: 409,
      statusMessage: `Tiket sudah pernah check-in sebelumnya atas nama ${record.attendeeName}.`,
    });
  }

  if (record.status === "cancelled") {
    throw createError({
      statusCode: 400,
      statusMessage: "Tiket ini telah dibatalkan dan tidak berlaku.",
    });
  }

  const now = new Date();
  await db
    .update(tickets)
    .set({
      status: "used",
      checkedInAt: now,
    })
    .where(eq(tickets.id, record.id));

  return {
    success: true,
    ticket: {
      ticketCode: record.ticketCode,
      attendeeName: record.attendeeName,
      ticketTypeName: record.ticketTypeName,
      eventTitle: record.eventTitle,
      checkedInAt: now.toISOString(),
    },
  };
});
