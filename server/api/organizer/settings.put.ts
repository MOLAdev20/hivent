import { eq } from "drizzle-orm";
import { z } from "zod";
import { organizerProfiles } from "../../database/schema";

const settingsSchema = z.object({
  brandName: z
    .string()
    .min(2, "Nama penyelenggara minimal 2 karakter")
    .max(150),
  contactPhone: z.string().min(8, "Nomor kontak tidak valid").max(30),
  bio: z.string().max(1000).optional().nullable(),
  bankName: z.string().min(2, "Pilih atau isi nama bank").max(100),
  accountNumber: z
    .string()
    .min(5, "Nomor rekening minimal 5 digit")
    .max(50)
    .regex(/^[0-9]+$/, "Nomor rekening hanya boleh berisi angka"),
  accountHolderName: z
    .string()
    .min(2, "Nama pemilik rekening wajib diisi")
    .max(150),
});

export default defineEventHandler(async (event) => {
  const organizerId = event.context.user?.id;
  if (!organizerId) {
    throw createError({ statusCode: 401, statusMessage: "Sesi tidak valid." });
  }

  const body = await readBody(event);
  const parsed = settingsSchema.safeParse(body);

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || "Data tidak valid.",
    });
  }

  const payload = parsed.data;

  const [existing] = await db
    .select({ id: organizerProfiles.id })
    .from(organizerProfiles)
    .where(eq(organizerProfiles.userId, organizerId))
    .limit(1);

  if (existing) {
    await db
      .update(organizerProfiles)
      .set({
        brandName: payload.brandName.trim(),
        contactPhone: payload.contactPhone.trim(),
        bio: payload.bio?.trim() || null,
        bankName: payload.bankName.trim(),
        accountNumber: payload.accountNumber.trim(),
        accountHolderName: payload.accountHolderName.trim().toUpperCase(),
      })
      .where(eq(organizerProfiles.id, existing.id));
  } else {
    await db.insert(organizerProfiles).values({
      userId: organizerId,
      brandName: payload.brandName.trim(),
      contactPhone: payload.contactPhone.trim(),
      bio: payload.bio?.trim() || null,
      bankName: payload.bankName.trim(),
      accountNumber: payload.accountNumber.trim(),
      accountHolderName: payload.accountHolderName.trim().toUpperCase(),
    });
  }

  return { success: true };
});
