import { createClient } from "@supabase/supabase-js";
import { eq } from "drizzle-orm";
import { withdrawals } from "../../../database/schema";

export default defineEventHandler(async (event) => {
  const withdrawalId = Number(getRouterParam(event, "id"));
  if (!withdrawalId || Number.isNaN(withdrawalId)) {
    throw createError({
      statusCode: 400,
      statusMessage: "ID pengajuan tidak valid.",
    });
  }

  const [wd] = await db
    .select()
    .from(withdrawals)
    .where(eq(withdrawals.id, withdrawalId))
    .limit(1);

  if (!wd) {
    throw createError({
      statusCode: 404,
      statusMessage: "Pengajuan penarikan tidak ditemukan.",
    });
  }

  if (wd.status !== "pending") {
    throw createError({
      statusCode: 400,
      statusMessage: "Pengajuan ini sudah diproses sebelumnya.",
    });
  }

  const formData = await readMultipartFormData(event);
  if (!formData) {
    throw createError({
      statusCode: 400,
      statusMessage: "Format data tidak valid.",
    });
  }

  const statusField = formData
    .find((item) => item.name === "status")
    ?.data?.toString("utf-8");
  const adminNoteField = formData
    .find((item) => item.name === "adminNote")
    ?.data?.toString("utf-8");
  const proofFile = formData.find((item) => item.name === "proof");

  if (statusField !== "approved" && statusField !== "rejected") {
    throw createError({
      statusCode: 400,
      statusMessage: "Status aksi tidak valid.",
    });
  }

  let transferProofUrl: string | null = null;

  // Jika disetujui, wajib melampirkan bukti transfer (gambar atau PDF)
  if (statusField === "approved") {
    if (!proofFile || !proofFile.data || proofFile.data.length === 0) {
      throw createError({
        statusCode: 400,
        statusMessage:
          "Lampiran bukti transfer wajib diunggah sebelum konfirmasi selesai.",
      });
    }

    const allowedMime = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/pdf",
    ];
    if (!proofFile.type || !allowedMime.includes(proofFile.type)) {
      throw createError({
        statusCode: 400,
        statusMessage:
          "Format bukti transfer harus berupa JPG, PNG, WEBP, atau PDF.",
      });
    }

    if (proofFile.data.length > 3 * 1024 * 1024) {
      throw createError({
        statusCode: 400,
        statusMessage: "Ukuran file bukti transfer maksimal 3MB.",
      });
    }

    const supabaseUrl = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (!supabaseUrl || !supabaseKey) {
      throw createError({
        statusCode: 500,
        statusMessage:
          "Konfigurasi SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum diatur.",
      });
    }

    const supabase = createClient(supabaseUrl, supabaseKey);
    const rawExt =
      proofFile.type.split("/")[1]?.replace("jpeg", "jpg") || "jpg";
    const ext = rawExt.replace(/[^a-z0-9]/gi, "") || "jpg";
    const filePath = `withdrawals/${wd.withdrawalCode}-${Date.now()}.${ext}`;

    const bucketName =
      process.env.SUPABASE_BUCKET_WITHDRAWALS?.trim() ||
      process.env.SUPABASE_BUCKET_BANNERS?.trim() ||
      "event-banners";

    const { error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(filePath, proofFile.data, {
        contentType: proofFile.type,
        upsert: true,
      });

    if (uploadError) {
      throw createError({
        statusCode: 500,
        statusMessage: `Gagal mengunggah bukti transfer: ${uploadError.message}`,
      });
    }

    const { data: publicUrlData } = supabase.storage
      .from(bucketName)
      .getPublicUrl(filePath);

    transferProofUrl = publicUrlData.publicUrl;
  }

  await db
    .update(withdrawals)
    .set({
      status: statusField,
      adminNote: adminNoteField?.trim() || null,
      transferProofUrl,
      processedAt: new Date(),
    })
    .where(eq(withdrawals.id, withdrawalId));

  return {
    success: true,
    transferProofUrl,
  };
});
