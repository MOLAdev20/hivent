<script setup lang="ts">
import {
  Search,
  Download,
  ReceiptText,
  Wallet,
  ShieldCheck,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  Ticket,
  X,
  Eye,
  Filter,
} from "@lucide/vue";

definePageMeta({
  layout: "organizer",
  middleware: "organizer",
});

type PaymentStatus = "pending" | "paid" | "expired" | "failed";
type EscrowStatus = "none" | "held" | "released" | "refunded";

interface TransactionItem {
  id: number;
  ticketTypeName: string;
  quantity: number;
  unitPrice: string;
  subtotal: string;
}

interface TransactionRecord {
  id: number;
  orderCode: string;
  eventId: number;
  eventTitle: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  totalAmount: string;
  paymentStatus: PaymentStatus;
  escrowStatus: EscrowStatus;
  paymentMethod: string | null;
  paidAt: string | null;
  createdAt: string;
  totalTickets: number;
  items: TransactionItem[];
}

interface TransactionsResponse {
  events: Array<{ id: number; title: string }>;
  summary: {
    grossRevenue: number;
    escrowHeldAmount: number;
    releasedAmount: number;
    paidTransactionsCount: number;
    totalTicketsSold: number;
  };
  transactions: TransactionRecord[];
}

const headers = useRequestHeaders(["cookie"]);
const { data } = await useFetch<TransactionsResponse>(
  "/api/organizer/transactions",
  {
    headers,
  },
);

const searchQuery = ref("");
const selectedStatus = ref<"all" | PaymentStatus>("all");
const selectedEventId = ref<"all" | number>("all");
const activeTransaction = ref<TransactionRecord | null>(null);

const statusTabs: Array<{ label: string; value: "all" | PaymentStatus }> = [
  { label: "Semua", value: "all" },
  { label: "Lunas", value: "paid" },
  { label: "Menunggu Bayar", value: "pending" },
  { label: "Kedaluwarsa", value: "expired" },
  { label: "Gagal", value: "failed" },
];

const filteredTransactions = computed(() => {
  const list = data.value?.transactions ?? [];
  return list.filter((trx) => {
    const matchStatus =
      selectedStatus.value === "all" ||
      trx.paymentStatus === selectedStatus.value;
    const matchEvent =
      selectedEventId.value === "all" || trx.eventId === selectedEventId.value;
    const kw = searchQuery.value.toLowerCase().trim();
    const matchSearch =
      !kw ||
      trx.orderCode.toLowerCase().includes(kw) ||
      trx.customerName.toLowerCase().includes(kw) ||
      trx.customerEmail.toLowerCase().includes(kw) ||
      trx.eventTitle.toLowerCase().includes(kw);

    return matchStatus && matchEvent && matchSearch;
  });
});

const paymentStatusConfig: Record<
  PaymentStatus,
  { label: string; classes: string; icon: any }
> = {
  paid: {
    label: "Lunas",
    classes: "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
    icon: CheckCircle2,
  },
  pending: {
    label: "Menunggu Bayar",
    classes: "bg-amber-50 text-amber-800 ring-amber-600/20",
    icon: Clock,
  },
  expired: {
    label: "Kedaluwarsa",
    classes: "bg-stone-100 text-stone-600 ring-stone-500/20",
    icon: AlertCircle,
  },
  failed: {
    label: "Gagal",
    classes: "bg-rose-50 text-rose-700 ring-rose-600/20",
    icon: XCircle,
  },
};

const escrowLabelMap: Record<EscrowStatus, { label: string; classes: string }> =
  {
    none: { label: "—", classes: "text-stone-400" },
    held: { label: "Ditahan Rekber", classes: "text-amber-700 font-semibold" },
    released: {
      label: "Diteruskan ke Saldo",
      classes: "text-emerald-700 font-semibold",
    },
    refunded: {
      label: "Dikembalikan (Refund)",
      classes: "text-rose-700 font-semibold",
    },
  };

const formatRupiah = (val: string | number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(val || 0));
};

const formatDateTime = (iso: string | null) => {
  if (!iso) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
};

// Export CSV untuk kebutuhan akuntansi EO
const exportCsv = () => {
  const rows = filteredTransactions.value;
  if (!rows.length) return;

  const headersCsv = [
    "Kode Order",
    "Tanggal Transaksi",
    "Nama Acara",
    "Nama Pembeli",
    "Email",
    "No HP",
    "Jumlah Tiket",
    "Rincian Tiket",
    "Total Pembayaran",
    "Metode Bayar",
    "Status Pembayaran",
    "Status Rekber",
  ];

  const csvLines = [
    headersCsv.join(","),
    ...rows.map((r) => {
      const itemsText = r.items
        .map((i) => `${i.ticketTypeName} (x${i.quantity})`)
        .join("; ");
      return [
        `"${r.orderCode}"`,
        `"${formatDateTime(r.createdAt)}"`,
        `"${r.eventTitle.replace(/"/g, '""')}"`,
        `"${r.customerName.replace(/"/g, '""')}"`,
        `"${r.customerEmail}"`,
        `"${r.customerPhone}"`,
        r.totalTickets,
        `"${itemsText.replace(/"/g, '""')}"`,
        Number(r.totalAmount || 0),
        `"${r.paymentMethod || "-"}"`,
        `"${paymentStatusConfig[r.paymentStatus].label}"`,
        `"${escrowLabelMap[r.escrowStatus].label}"`,
      ].join(",");
    }),
  ];

  const blob = new Blob([csvLines.join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `laporan-transaksi-hivent-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
};
</script>

<template>
  <div class="space-y-6 pb-16">
    <!-- Page Header -->
    <div
      class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <h1 class="text-2xl font-bold tracking-tight text-stone-900">
          Laporan Transaksi
        </h1>
        <p class="mt-1 text-sm text-stone-500">
          Rekapitulasi penjualan tiket, status pembayaran peserta, dan riwayat
          dana masuk rekber.
        </p>
      </div>

      <button
        type="button"
        :disabled="filteredTransactions.length === 0"
        class="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-xs font-semibold text-stone-800 shadow-2xs hover:bg-stone-50 disabled:opacity-50 transition-colors"
        @click="exportCsv"
      >
        <Download class="h-4 w-4 text-emerald-800" />
        Export CSV ({{ filteredTransactions.length }})
      </button>
    </div>

    <!-- KPI Summary Cards -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div class="rounded-2xl border border-stone-200/90 bg-white p-5">
        <div
          class="flex items-center justify-between text-xs font-medium text-stone-500"
        >
          <span>Total Penjualan Lunas</span>
          <Wallet class="h-4 w-4 text-emerald-800" />
        </div>
        <p class="mt-2 text-2xl font-bold text-stone-900">
          {{ formatRupiah(data?.summary.grossRevenue ?? 0) }}
        </p>
        <p class="mt-1 text-[11px] text-stone-500">
          Dari {{ data?.summary.paidTransactionsCount ?? 0 }} transaksi sukses
        </p>
      </div>

      <div class="rounded-2xl border border-stone-200/90 bg-white p-5">
        <div
          class="flex items-center justify-between text-xs font-medium text-stone-500"
        >
          <span>Dana Tertahan Rekber</span>
          <ShieldCheck class="h-4 w-4 text-amber-600" />
        </div>
        <p class="mt-2 text-2xl font-bold text-amber-700">
          {{ formatRupiah(data?.summary.escrowHeldAmount ?? 0) }}
        </p>
        <p class="mt-1 text-[11px] text-stone-500">
          Cair otomatis setelah acara selesai
        </p>
      </div>

      <div class="rounded-2xl border border-stone-200/90 bg-white p-5">
        <div
          class="flex items-center justify-between text-xs font-medium text-stone-500"
        >
          <span>Dana Diteruskan</span>
          <CheckCircle2 class="h-4 w-4 text-emerald-800" />
        </div>
        <p class="mt-2 text-2xl font-bold text-emerald-800">
          {{ formatRupiah(data?.summary.releasedAmount ?? 0) }}
        </p>
        <p class="mt-1 text-[11px] text-stone-500">
          Masuk ke saldo siap tarik EO
        </p>
      </div>

      <div class="rounded-2xl border border-stone-200/90 bg-white p-5">
        <div
          class="flex items-center justify-between text-xs font-medium text-stone-500"
        >
          <span>Total Tiket Terjual</span>
          <Ticket class="h-4 w-4 text-emerald-800" />
        </div>
        <p class="mt-2 text-2xl font-bold text-stone-900">
          {{ data?.summary.totalTicketsSold ?? 0 }}
          <span class="text-xs font-normal text-stone-400">tiket</span>
        </p>
        <p class="mt-1 text-[11px] text-stone-500">
          Seluruh acara aktif & selesai
        </p>
      </div>
    </div>

    <!-- Filter Bar -->
    <div
      class="flex flex-col gap-3 rounded-2xl border border-stone-200/90 bg-white p-4 lg:flex-row lg:items-center lg:justify-between"
    >
      <!-- Status Pills -->
      <div class="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
        <button
          v-for="tab in statusTabs"
          :key="tab.value"
          type="button"
          :class="[
            'rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors',
            selectedStatus === tab.value
              ? 'bg-stone-900 text-white'
              : 'border border-stone-200 bg-stone-50/70 text-stone-600 hover:bg-stone-100',
          ]"
          @click="selectedStatus = tab.value"
        >
          {{ tab.label }}
        </button>
      </div>

      <!-- Event Dropdown & Search -->
      <div class="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div class="relative">
          <Filter
            class="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400"
          />
          <select
            v-model="selectedEventId"
            class="w-full rounded-xl border border-stone-200 bg-white py-2 pl-8 pr-8 text-xs font-medium text-stone-700 focus:border-emerald-700 focus:outline-none sm:w-52"
          >
            <option value="all">Semua Acara</option>
            <option
              v-for="ev in data?.events ?? []"
              :key="ev.id"
              :value="ev.id"
            >
              {{ ev.title }}
            </option>
          </select>
        </div>

        <div class="relative w-full sm:w-64">
          <Search
            class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
          />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Cari kode order, nama, email..."
            class="w-full rounded-xl border border-stone-200 bg-white py-2 pl-9 pr-3 text-xs text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none"
          />
        </div>
      </div>
    </div>

    <!-- Transactions Table -->
    <div
      class="overflow-hidden rounded-2xl border border-stone-200/90 bg-white"
    >
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead
            class="border-b border-stone-200 bg-stone-50/80 text-[11px] font-semibold uppercase tracking-wider text-stone-500"
          >
            <tr>
              <th class="px-5 py-3.5">Kode Order & Waktu</th>
              <th class="px-5 py-3.5">Pembeli</th>
              <th class="px-5 py-3.5">Acara & Tiket</th>
              <th class="px-5 py-3.5">Total Bayar</th>
              <th class="px-5 py-3.5">Status</th>
              <th class="px-5 py-3.5 text-right">Detail</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-stone-100">
            <tr v-if="filteredTransactions.length === 0">
              <td colspan="6" class="px-6 py-14 text-center">
                <div
                  class="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-stone-100 text-stone-400"
                >
                  <ReceiptText class="h-5 w-5" />
                </div>
                <p class="mt-3 text-sm font-semibold text-stone-800">
                  Belum ada transaksi ditemukan
                </p>
                <p class="mt-1 text-xs text-stone-500">
                  Coba ubah filter status, acara, atau kata kunci pencarian
                  kamu.
                </p>
              </td>
            </tr>

            <tr
              v-for="trx in filteredTransactions"
              :key="trx.id"
              class="cursor-pointer transition-colors hover:bg-stone-50/80"
              @click="activeTransaction = trx"
            >
              <td class="px-5 py-4 align-top">
                <p class="font-mono text-xs font-bold text-stone-900">
                  {{ trx.orderCode }}
                </p>
                <p class="mt-0.5 text-[11px] text-stone-500">
                  {{ formatDateTime(trx.createdAt) }}
                </p>
              </td>

              <td class="px-5 py-4 align-top">
                <p class="text-xs font-semibold text-stone-900">
                  {{ trx.customerName }}
                </p>
                <p class="mt-0.5 text-[11px] text-stone-500">
                  {{ trx.customerEmail }}
                </p>
              </td>

              <td class="px-5 py-4 align-top">
                <p
                  class="line-clamp-1 max-w-xs text-xs font-semibold text-stone-800"
                >
                  {{ trx.eventTitle }}
                </p>
                <div class="mt-1 flex flex-wrap gap-1">
                  <span
                    v-for="item in trx.items"
                    :key="item.id"
                    class="inline-block rounded bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-700"
                  >
                    {{ item.ticketTypeName }} ×{{ item.quantity }}
                  </span>
                </div>
              </td>

              <td class="px-5 py-4 align-top">
                <p class="text-xs font-bold text-stone-900">
                  {{ formatRupiah(trx.totalAmount) }}
                </p>
                <p
                  class="mt-0.5 text-[10px] uppercase tracking-wider text-stone-400"
                >
                  {{ trx.paymentMethod || "Midtrans" }}
                </p>
              </td>

              <td class="px-5 py-4 align-top">
                <span
                  :class="[
                    'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1',
                    paymentStatusConfig[trx.paymentStatus].classes,
                  ]"
                >
                  <component
                    :is="paymentStatusConfig[trx.paymentStatus].icon"
                    class="h-3 w-3"
                  />
                  {{ paymentStatusConfig[trx.paymentStatus].label }}
                </span>
                <p
                  v-if="trx.paymentStatus === 'paid'"
                  :class="[
                    'mt-1 text-[10px]',
                    escrowLabelMap[trx.escrowStatus].classes,
                  ]"
                >
                  {{ escrowLabelMap[trx.escrowStatus].label }}
                </p>
              </td>

              <td class="px-5 py-4 text-right align-top">
                <button
                  type="button"
                  class="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                  @click.stop="activeTransaction = trx"
                >
                  <Eye class="h-3.5 w-3.5 text-stone-500" />
                  Rincian
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Modal Detail Transaksi -->
    <Teleport to="body">
      <div
        v-if="activeTransaction"
        class="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-xs"
        @click.self="activeTransaction = null"
      >
        <div
          class="w-full max-w-lg overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xl"
        >
          <!-- Modal Header -->
          <div
            class="flex items-center justify-between border-b border-stone-100 px-6 py-4"
          >
            <div>
              <p class="font-mono text-xs font-bold text-emerald-800">
                {{ activeTransaction.orderCode }}
              </p>
              <h2 class="mt-0.5 text-base font-bold text-stone-900">
                Rincian Transaksi
              </h2>
            </div>
            <button
              type="button"
              class="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
              @click="activeTransaction = null"
            >
              <X class="h-5 w-5" />
            </button>
          </div>

          <!-- Modal Body -->
          <div class="space-y-5 p-6 text-xs">
            <div class="grid grid-cols-2 gap-4 rounded-xl bg-stone-50 p-4">
              <div>
                <p class="text-stone-400">Nama Pembeli</p>
                <p class="mt-0.5 font-bold text-stone-900">
                  {{ activeTransaction.customerName }}
                </p>
                <p class="text-stone-500">
                  {{ activeTransaction.customerEmail }}
                </p>
                <p class="text-stone-500">
                  {{ activeTransaction.customerPhone }}
                </p>
              </div>
              <div>
                <p class="text-stone-400">Waktu & Status</p>
                <p class="mt-0.5 font-semibold text-stone-900">
                  {{ formatDateTime(activeTransaction.createdAt) }}
                </p>
                <p
                  v-if="activeTransaction.paidAt"
                  class="mt-0.5 text-emerald-700"
                >
                  Lunas: {{ formatDateTime(activeTransaction.paidAt) }}
                </p>
                <p class="mt-1 text-stone-500">
                  Metode:
                  <strong class="uppercase text-stone-800">{{
                    activeTransaction.paymentMethod || "-"
                  }}</strong>
                </p>
              </div>
            </div>

            <div>
              <p class="mb-2 font-bold uppercase tracking-wider text-stone-400">
                Acara
              </p>
              <p class="text-sm font-bold text-stone-900">
                {{ activeTransaction.eventTitle }}
              </p>
            </div>

            <!-- Itemized Tickets -->
            <div>
              <p class="mb-2 font-bold uppercase tracking-wider text-stone-400">
                Rincian Tiket
              </p>
              <div
                class="divide-y divide-stone-100 rounded-xl border border-stone-200/80"
              >
                <div
                  v-for="item in activeTransaction.items"
                  :key="item.id"
                  class="flex items-center justify-between px-4 py-3"
                >
                  <div>
                    <p class="font-semibold text-stone-900">
                      {{ item.ticketTypeName }}
                    </p>
                    <p class="text-[11px] text-stone-500">
                      {{ item.quantity }} × {{ formatRupiah(item.unitPrice) }}
                    </p>
                  </div>
                  <span class="font-bold text-stone-900">{{
                    formatRupiah(item.subtotal)
                  }}</span>
                </div>
              </div>
            </div>

            <div
              class="flex items-center justify-between border-t border-stone-100 pt-4"
            >
              <span class="text-sm font-semibold text-stone-600"
                >Total Pembayaran</span
              >
              <span class="text-lg font-extrabold text-emerald-800">
                {{ formatRupiah(activeTransaction.totalAmount) }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
