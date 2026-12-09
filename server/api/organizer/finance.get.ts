import { and, desc, eq, isNull } from "drizzle-orm";
import {
  events,
  orders,
  organizerProfiles,
  withdrawals,
} from "../../database/schema";

export default defineEventHandler(async (event) => {
  const organizerId = event.context.user?.id;
  if (!organizerId) {
    throw createError({ statusCode: 401, statusMessage: "Sesi tidak valid." });
  }

  const [profile] = await db
    .select()
    .from(organizerProfiles)
    .where(eq(organizerProfiles.userId, organizerId))
    .limit(1);

  // Ambil semua acara milik EO
  const organizerEvents = await db
    .select({
      id: events.id,
      title: events.title,
      endDatetime: events.endDatetime,
      status: events.status,
    })
    .from(events)
    .where(and(eq(events.userId, organizerId), isNull(events.deletedAt)))
    .orderBy(desc(events.startDatetime));

  // Ambil semua order lunas untuk menghitung rekber held vs released
  const paidOrders = await db
    .select({
      id: orders.id,
      eventId: orders.eventId,
      totalAmount: orders.totalAmount,
      escrowStatus: orders.escrowStatus,
    })
    .from(orders)
    .innerJoin(events, eq(orders.eventId, events.id))
    .where(
      and(eq(events.userId, organizerId), eq(orders.paymentStatus, "paid")),
    );

  // Ambil riwayat withdrawal EO
  const withdrawalHistory = await db
    .select()
    .from(withdrawals)
    .where(eq(withdrawals.userId, organizerId))
    .orderBy(desc(withdrawals.createdAt));

  const escrowHeldAmount = paidOrders
    .filter((o) => o.escrowStatus === "held")
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  const totalReleasedAmount = paidOrders
    .filter((o) => o.escrowStatus === "released")
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  const approvedWithdrawnAmount = withdrawalHistory
    .filter((w) => w.status === "approved")
    .reduce((sum, w) => sum + Number(w.amount || 0), 0);

  const pendingWithdrawalAmount = withdrawalHistory
    .filter((w) => w.status === "pending")
    .reduce((sum, w) => sum + Number(w.amount || 0), 0);

  const availableBalance = Math.max(
    0,
    totalReleasedAmount - approvedWithdrawnAmount - pendingWithdrawalAmount,
  );

  // Rincian dana rekber per acara
  const eventBreakdown = organizerEvents.map((ev) => {
    const evOrders = paidOrders.filter((o) => o.eventId === ev.id);
    const held = evOrders
      .filter((o) => o.escrowStatus === "held")
      .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
    const released = evOrders
      .filter((o) => o.escrowStatus === "released")
      .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

    return {
      ...ev,
      heldAmount: held,
      releasedAmount: released,
      totalPaidOrders: evOrders.length,
    };
  });

  return {
    bankAccount: profile
      ? {
          bankName: profile.bankName,
          accountNumber: profile.accountNumber,
          accountHolderName: profile.accountHolderName,
        }
      : null,
    summary: {
      availableBalance,
      escrowHeldAmount,
      totalReleasedAmount,
      approvedWithdrawnAmount,
      pendingWithdrawalAmount,
    },
    eventBreakdown,
    withdrawals: withdrawalHistory,
  };
});
