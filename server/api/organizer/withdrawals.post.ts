import crypto from "node:crypto";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import {
  events,
  orders,
  organizerProfiles,
  withdrawals,
} from "../../database/schema";

const withdrawSchema = z.object({
  amount: z.coerce
    .number()
    .min(50000, "Minimal penarikan dana adalah Rp 50.000"),
});

export default defineEventHandler(async (event) => {
  const organizerId = event.context.user?.id;
  if (!organizerId) {
    throw createError({ statusCode: 401, statusMessage: "Sesi tidak valid." });
  }

  const body = await readBody(event);
  const parsed = withdrawSchema.safeParse(body);
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage:
        parsed.error.issues[0]?.message || "Nominal penarikan tidak valid.",
    });
  }

  // 1. Pastikan rekening bank sudah diatur
  const [profile] = await db
    .select()
    .from(organizerProfiles)
    .where(eq(organizerProfiles.userId, organizerId))
    .limit(1);

  if (!profile || !profile.bankName || !profile.accountNumber) {
    throw createError({
      statusCode: 400,
      statusMessage:
        "Lengkapi data rekening bank terlebih dahulu di menu Pengaturan EO.",
    });
  }

  // 2. Hitung saldo tersedia secara real-time di server
  const paidOrders = await db
    .select({
      totalAmount: orders.totalAmount,
      escrowStatus: orders.escrowStatus,
    })
    .from(orders)
    .innerJoin(events, eq(orders.eventId, events.id))
    .where(
      and(eq(events.userId, organizerId), eq(orders.paymentStatus, "paid")),
    );

  const totalReleased = paidOrders
    .filter((o) => o.escrowStatus === "released")
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  const existingWithdrawals = await db
    .select({
      amount: withdrawals.amount,
      status: withdrawals.status,
    })
    .from(withdrawals)
    .where(eq(withdrawals.userId, organizerId));

  const lockedOrPaidWithdrawals = existingWithdrawals
    .filter((w) => w.status === "pending" || w.status === "approved")
    .reduce((sum, w) => sum + Number(w.amount || 0), 0);

  const availableBalance = Math.max(0, totalReleased - lockedOrPaidWithdrawals);

  if (parsed.data.amount > availableBalance) {
    throw createError({
      statusCode: 400,
      statusMessage: "Nominal melebihi saldo siap tarik yang tersedia.",
    });
  }

  // 3. Simpan pengajuan withdrawal (snapshot data rekening saat pengajuan)
  const withdrawalCode = `WD-${Date.now().toString().slice(-6)}${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

  await db.insert(withdrawals).values({
    withdrawalCode,
    userId: organizerId,
    amount: parsed.data.amount.toFixed(2),
    bankName: profile.bankName,
    accountNumber: profile.accountNumber,
    accountHolderName: profile.accountHolderName,
    status: "pending",
  });

  return {
    success: true,
    withdrawalCode,
  };
});
