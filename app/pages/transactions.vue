<script setup lang="ts">
import {
  ReceiptText,
  ShieldCheck,
  Clock,
  CheckCircle2,
  XCircle,
  CreditCard,
  RotateCcw,
} from "@lucide/vue";

definePageMeta({
  layout: "attendee",
  middleware: "attendee",
});

interface TransactionItem {
  id: number;
  orderCode: string;
  totalAmount: string;
  paymentStatus: "pending" | "paid" | "expired" | "failed";
  escrowStatus: "none" | "held" | "released" | "refunded";
  snapToken: string | null;
  paymentMethod: string | null;
  createdAt: string;
  eventTitle: string;
  eventSlug: string;
  eventStart: string;
}

const headers = useRequestHeaders(["cookie"]);
const { data: transactions, refresh } = await useFetch<TransactionItem[]>(
  "/api/my/transactions",
  {
    headers,
    default: () => [],
  },
);

const syncPendingOrders = async (redirectOnPaid = false) => {
  const pendingList = transactions.value.filter(
    (tx) => tx.paymentStatus === "pending",
  );
  if (pendingList.length === 0) return;

  let anyPaid = false;
  for (const tx of pendingList) {
    const res = await $fetch<{ status: string }>(
      `/api/orders/${tx.orderCode}/sync`,
      {
        method: "POST",
      },
    ).catch(() => ({ status: "pending" }));

    if (res.status === "paid") {
      anyPaid = true;
    }
  }

  await refresh();
  if (anyPaid && redirectOnPaid) {
    await navigateTo("/my-tickets");
  }
};

let pollTimer: ReturnType<typeof setInterval> | null = null;

onMounted(() => {
  syncPendingOrders(false);
  pollTimer = setInterval(() => {
    syncPendingOrders(false);
  }, 5000);
});

onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer);
});

const resumePayment = (tx: TransactionItem) => {
  if (!tx.snapToken || !window.snap) return;
  window.snap.pay(tx.snapToken, {
    onSuccess: () => syncPendingOrders(true),
    onPending: () => refresh(),
    onClose: () => syncPendingOrders(true),
  });
};

const formatRupiah = (val: string | number) => {
  const num = Number(val || 0);
  if (num <= 0) return "Gratis";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
};
</script>

<template>
  <div class="space-y-4 p-4">
    <div>
      <h1 class="text-lg font-bold text-stone-900">Transaksi</h1>
      <p class="text-xs text-stone-500">
        Status pembayaran diperbarui secara otomatis.
      </p>
    </div>

    <div
      v-if="transactions.length === 0"
      class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white px-5 py-14 text-center"
    >
      <ReceiptText class="h-8 w-8 text-stone-400" />
      <h2 class="mt-3 text-sm font-bold text-stone-900">
        Belum ada riwayat pesanan
      </h2>
      <p class="mt-1 text-xs text-stone-500">
        Pesanan tiket yang kamu buat akan muncul di sini.
      </p>
    </div>

    <div v-else class="space-y-3">
      <div
        v-for="tx in transactions"
        :key="tx.id"
        class="rounded-2xl border border-stone-200/90 bg-white p-4 space-y-3"
      >
        <div class="flex items-center justify-between text-[11px]">
          <span class="font-mono font-semibold text-stone-500">{{
            tx.orderCode
          }}</span>

          <span
            v-if="tx.escrowStatus === 'refunded'"
            class="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 font-bold text-rose-700"
          >
            <RotateCcw class="h-3 w-3" />
            Dana Dikembalikan
          </span>
          <span
            v-else-if="tx.paymentStatus === 'paid'"
            class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-bold text-emerald-800"
          >
            <CheckCircle2 class="h-3 w-3" />
            Lunas
          </span>
          <span
            v-else-if="tx.paymentStatus === 'pending'"
            class="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 font-bold text-amber-800"
          >
            <Clock class="h-3 w-3" />
            Menunggu Bayar
          </span>
          <span
            v-else
            class="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 font-bold text-rose-700"
          >
            <XCircle class="h-3 w-3" />
            {{ tx.paymentStatus === "expired" ? "Kedaluwarsa" : "Gagal" }}
          </span>
        </div>

        <div>
          <h3 class="text-sm font-bold text-stone-900">{{ tx.eventTitle }}</h3>
          <p
            :class="[
              'mt-1 text-base font-extrabold',
              tx.escrowStatus === 'refunded'
                ? 'text-stone-400 line-through'
                : 'text-emerald-800',
            ]"
          >
            {{ formatRupiah(tx.totalAmount) }}
          </p>
        </div>

        <!-- Banner Status Rekber -->
        <div
          v-if="tx.escrowStatus === 'refunded'"
          class="flex items-center gap-1.5 rounded-xl bg-rose-50/90 px-3 py-2 text-[11px] font-medium text-rose-800"
        >
          <RotateCcw class="h-3.5 w-3.5 shrink-0 text-rose-600" />
          <span>Dana telah dikembalikan (Refund) oleh Admin Hivent</span>
        </div>

        <div
          v-else-if="tx.paymentStatus === 'paid' && tx.escrowStatus === 'held'"
          class="flex items-center gap-1.5 rounded-xl bg-emerald-50/80 px-3 py-2 text-[11px] font-medium text-emerald-900"
        >
          <ShieldCheck class="h-3.5 w-3.5 shrink-0 text-emerald-700" />
          <span>Dana aman ditahan di Rekening Bersama Hivent</span>
        </div>

        <div v-if="tx.paymentStatus === 'pending' && tx.snapToken" class="pt-1">
          <button
            type="button"
            class="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-800 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900"
            @click="resumePayment(tx)"
          >
            <CreditCard class="h-3.5 w-3.5" />
            Lanjutkan Bayar
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
