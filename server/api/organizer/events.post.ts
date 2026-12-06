import { events, ticketTypes } from "../../database/schema";
import { EVENT_CATEGORIES, type EventCategory } from "#shared/constants/event";

interface TicketInput {
  name: string;
  price: number;
  quota: number;
  maxPurchase: number;
  saleStart?: string | null;
  saleEnd?: string | null;
}

interface CreateEventBody {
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
  status: "draft" | "published";
  tickets: TicketInput[];
}

function generateSlug(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
  const suffix = Math.random().toString(36).substring(2, 7);
  return `${base}-${suffix}`;
}

export default defineEventHandler(async (event) => {
  const organizerId = event.context.user?.id ?? 1;
  const body = await readBody<CreateEventBody>(event);

  // Bersihkan tag HTML untuk cek apakah deskripsi benar-benar terisi teks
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
      statusMessage: "Minimal harus membuat 1 jenis tiket.",
    });
  }

  const slug = generateSlug(body.title);

  const createdEventId = await db.transaction(async (tx) => {
    const [insertResult] = await tx.insert(events).values({
      userId: organizerId,
      title: body.title.trim(),
      slug,
      bannerUrl: null,
      category: body.category,
      description: body.description.trim(),
      termsAndConditions: null,
      contactInfo: body.contactInfo.trim(),
      startDatetime: new Date(body.startDatetime),
      endDatetime: new Date(body.endDatetime),
      locationType: body.locationType === "online" ? "online" : "offline",
      venueName: body.venueName?.trim() || null,
      city: body.locationType === "offline" ? body.city?.trim() || null : null,
      address:
        body.locationType === "offline" ? body.address?.trim() || null : null,
      mapsUrl:
        body.locationType === "offline" ? body.mapsUrl?.trim() || null : null,
      status: body.status === "published" ? "published" : "draft",
    });

    const newEventId = insertResult.insertId;

    const ticketRows = body.tickets.map((t) => ({
      eventId: newEventId,
      name: t.name.trim(),
      price: Number(t.price || 0).toFixed(2),
      quota: Math.max(1, Number(t.quota || 1)),
      maxPurchase: Math.max(1, Number(t.maxPurchase || 5)),
      saleStart: t.saleStart ? new Date(t.saleStart) : null,
      saleEnd: t.saleEnd ? new Date(t.saleEnd) : null,
    }));

    await tx.insert(ticketTypes).values(ticketRows);

    return newEventId;
  });

  return {
    success: true,
    message:
      body.status === "published"
        ? "Acara berhasil dipublikasikan!"
        : "Acara berhasil disimpan sebagai draft.",
    data: {
      id: createdEventId,
      slug,
    },
  };
});
