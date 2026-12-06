import { and, eq, inArray, isNull, notInArray } from "drizzle-orm";
import { events, ticketTypes } from "../../../database/schema";
import { EVENT_CATEGORIES, type EventCategory } from "#shared/constants/event";

interface TicketUpdateInput {
  id?: number;
  name: string;
  price: number;
  quota: number;
  maxPurchase: number;
}

interface UpdateEventBody {
  title: string;
  category: EventCategory;
  description: string;
  contactInfo: string;
  startDatetime: string;
  endDatetime: string;
  locationType: "offline" | "online";
  venueName?: string | null;
  city?: string | null;
  address?: string | null;
  mapsUrl?: string | null;
  status: "draft" | "published" | "completed" | "cancelled";
  tickets: TicketUpdateInput[];
}

export default defineEventHandler(async (event) => {
  const organizerId = event.context.user?.id ?? 1;
  const eventId = Number(getRouterParam(event, "id"));

  if (!eventId || Number.isNaN(eventId)) {
    throw createError({
      statusCode: 400,
      statusMessage: "ID acara tidak valid.",
    });
  }

  const body = await readBody<UpdateEventBody>(event);

  // 1. Validasi dasar
  const plainDescription = (body.description || "")
    .replace(/<[^>]*>/g, "")
    .trim();
  if (!body.title?.trim() || !plainDescription || !body.contactInfo?.trim()) {
    throw createError({
      statusCode: 400,
      statusMessage: "Judul, deskripsi acara, dan kontak panitia wajib diisi.",
    });
  }

  const validCategories = EVENT_CATEGORIES.map((c) => c.value);
  if (!validCategories.includes(body.category)) {
    throw createError({
      statusCode: 400,
      statusMessage: "Kategori acara tidak valid.",
    });
  }

  if (!body.startDatetime || !body.endDatetime) {
    throw createError({
      statusCode: 400,
      statusMessage: "Waktu mulai dan selesai acara wajib diisi.",
    });
  }

  if (new Date(body.endDatetime) <= new Date(body.startDatetime)) {
    throw createError({
      statusCode: 400,
      statusMessage: "Waktu selesai harus lebih akhir dari waktu mulai.",
    });
  }

  if (!Array.isArray(body.tickets) || body.tickets.length === 0) {
    throw createError({
      statusCode: 400,
      statusMessage: "Minimal harus terdapat 1 kategori tiket.",
    });
  }

  // Pastikan acara memang milik organizer ini
  const [existingEvent] = await db
    .select({ id: events.id, status: events.status })
    .from(events)
    .where(
      and(
        eq(events.id, eventId),
        eq(events.userId, organizerId),
        isNull(events.deletedAt),
      ),
    )
    .limit(1);

  if (!existingEvent) {
    throw createError({
      statusCode: 404,
      statusMessage: "Acara tidak ditemukan.",
    });
  }

  // 2. Jalankan update acara & sinkronisasi tiket dalam 1 transaksi
  await db.transaction(async (tx) => {
    await tx
      .update(events)
      .set({
        title: body.title.trim(),
        category: body.category,
        description: body.description.trim(),
        contactInfo: body.contactInfo.trim(),
        startDatetime: new Date(body.startDatetime),
        endDatetime: new Date(body.endDatetime),
        locationType: body.locationType === "online" ? "online" : "offline",
        venueName: body.venueName?.trim() || null,
        city:
          body.locationType === "offline" ? body.city?.trim() || null : null,
        address:
          body.locationType === "offline" ? body.address?.trim() || null : null,
        mapsUrl:
          body.locationType === "offline" ? body.mapsUrl?.trim() || null : null,
        status: body.status || existingEvent.status,
      })
      .where(eq(events.id, eventId));

    // Kelola perubahan ticket_types (hapus yang dibuang, update yang ada, insert yang baru)
    const incomingIds = body.tickets
      .map((t) => t.id)
      .filter((id): id is number => typeof id === "number" && id > 0);

    if (incomingIds.length > 0) {
      await tx
        .delete(ticketTypes)
        .where(
          and(
            eq(ticketTypes.eventId, eventId),
            notInArray(ticketTypes.id, incomingIds),
          ),
        );
    } else {
      await tx.delete(ticketTypes).where(eq(ticketTypes.eventId, eventId));
    }

    for (const t of body.tickets) {
      const payload = {
        name: t.name.trim(),
        price: Number(t.price || 0).toFixed(2),
        quota: Math.max(1, Number(t.quota || 1)),
        maxPurchase: Math.max(1, Number(t.maxPurchase || 5)),
      };

      if (t.id) {
        await tx
          .update(ticketTypes)
          .set(payload)
          .where(
            and(eq(ticketTypes.id, t.id), eq(ticketTypes.eventId, eventId)),
          );
      } else {
        await tx.insert(ticketTypes).values({
          eventId,
          ...payload,
        });
      }
    }
  });

  return {
    success: true,
    message: "Perubahan acara berhasil disimpan.",
  };
});
