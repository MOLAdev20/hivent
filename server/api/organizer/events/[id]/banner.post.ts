import { createClient } from "@supabase/supabase-js";
import { and, eq, isNull } from "drizzle-orm";
import { events } from "../../../../database/schema";

export default defineEventHandler(async (event) => {
  const organizerId = event.context.user.id;
  const eventId = Number(getRouterParam(event, "id"));

  if (!eventId) {
    throw createError({
      statusCode: 400,
      statusMessage: "ID acara tidak valid.",
    });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw createError({
      statusCode: 500,
      statusMessage:
        "Konfigurasi SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum diatur.",
    });
  }

  const formData = await readMultipartFormData(event);
  const file = formData?.find((item) => item.name === "banner");

  if (!file || !file.data || !file.type?.startsWith("image/")) {
    throw createError({
      statusCode: 400,
      statusMessage: "File gambar banner wajib diunggah.",
    });
  }

  if (file.data.length > 3 * 1024 * 1024) {
    throw createError({
      statusCode: 400,
      statusMessage: "Ukuran gambar maksimal 3MB.",
    });
  }

  const supabase = createClient(supabaseUrl, supabaseKey);
  const ext = file.type.split("/")[1]?.replace("jpeg", "jpg") || "jpg";
  const filePath = `hivent/event-${eventId}-${Date.now()}.${ext}`;

  const bucketName =
    process.env.SUPABASE_BUCKET_BANNERS?.trim() || "event-banners";

  const { error: uploadError } = await supabase.storage
    .from(bucketName)
    .upload(filePath, file.data, {
      contentType: file.type,
      upsert: true,
    });

  if (uploadError) {
    throw createError({
      statusCode: 500,
      statusMessage: `Gagal upload ke Supabase: ${uploadError.message}`,
    });
  }

  const { data: publicUrlData } = supabase.storage
    .from(bucketName)
    .getPublicUrl(filePath);

  const bannerUrl = publicUrlData.publicUrl;

  await db
    .update(events)
    .set({ bannerUrl })
    .where(
      and(
        eq(events.id, eventId),
        eq(events.userId, organizerId),
        isNull(events.deletedAt),
      ),
    );

  return { success: true, bannerUrl };
});
