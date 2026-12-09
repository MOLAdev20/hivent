<script setup lang="ts">
import {
  ShieldCheck,
  Unlock,
  Calendar,
  Loader2,
  CheckCircle2,
} from "@lucide/vue";

definePageMeta({
  layout: "admin",
  middleware: "admin",
});

interface EventEscrowItem {
  id: number;
  title: string;
  endDatetime: string;
  status: string;
  organizerDisplay: string;
  paidOrdersCount: number;
  heldAmount: number;
  releasedAmount: number;
}

interface AdminOverviewResponse {
  summary: {
    totalGmv: number;
    totalEscrowHeld: number;
    totalEscrowReleased: number;
  };
  events: EventEscrowItem[];
}

const headers = useRequestHeaders(["cookie"]);
const { data, refresh } = await useFetch<AdminOverviewResponse>(
  "/api/admin/overview",
  {
    headers,
  },
);

const releasingEventId = ref<number | null>(null);

const releaseEventEscrow = async (ev: EventEscrowItem) => {
  const ok = confirm(
    `Lepas dana rekber sebesar ${formatRupiah(ev.heldAmount)} untuk acara "${ev.title}" ke Saldo Siap Tarik EO?`,
  );
  if (!ok) return;

  releasingEventId.value = ev.id;
  try {
    await $fetch(`/api/admin/events/${ev.id}/release-escrow`, {
      method: "POST",
    });
    await refresh();
  } catch (err: any) {
    alert(err?.data?.statusMessage || "Gagal melepas dana rekber.");
  } finally {
    releasingEventId.value = null;
  }
};

const isEventFinished = (endIso: string) => new Date(endIso) < new Date();

const formatRupiah = (val: number | string) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(val || 0));
};

const formatDate = (iso: string | null) => {
  if (!iso) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
};
</script>

<template>
  <div class="space-y-6 pb-16">
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-stone-900">
        Pelepasan Dana Rekber
      </h1>
      <p class="mt-1 text-sm text-stone-500">
        Verifikasi acara yang telah selesai diselenggarakan dan lepaskan dana
        tiket ke Saldo Siap Tarik EO.
      </p>
    </div>

    <!-- KPI Ringkas -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div class="rounded-2xl border border-amber-200/90 bg-amber-50/70 p-5">
        <div
          class="flex items-center justify-between text-xs font-semibold text-amber-900"
        >
          <span>Total Dana Tertahan di Rekber</span>
          <ShieldCheck class="h-4 w-4 text-amber-700" />
        </div>
        <p class="mt-2 text-2xl font-extrabold text-amber-950">
          {{ formatRupiah(data?.summary.totalEscrowHeld ?? 0) }}
        </p>
      </div>

      <div class="rounded-2xl border border-stone-200/90 bg-white p-5">
        <div
          class="flex items-center justify-between text-xs font-medium text-stone-500"
        >
          <span>Total Dana Sudah Dilepas ke EO</span>
          <CheckCircle2 class="h-4 w-4 text-emerald-800" />
        </div>
        <p class="mt-2 text-2xl font-bold text-emerald-800">
          {{ formatRupiah(data?.summary.totalEscrowReleased ?? 0) }}
        </p>
      </div>
    </div>

    <!-- Tabel Acara -->
    <div
      class="overflow-hidden rounded-2xl border border-stone-200/90 bg-white"
    >
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead
            class="border-b border-stone-200 bg-stone-50/80 text-[11px] font-semibold uppercase tracking-wider text-stone-500"
          >
            <tr>
              <th class="px-5 py-3.5">Acara & Penyelenggara</th>
              <th class="px-5 py-3.5">Jadwal Selesai</th>
              <th class="px-5 py-3.5">Dana Tertahan</th>
              <th class="px-5 py-3.5">Sudah Dilepas</th>
              <th class="px-5 py-3.5 text-right">Aksi Admin</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-stone-100 text-xs">
            <tr
              v-for="ev in data?.events ?? []"
              :key="ev.id"
              class="hover:bg-stone-50/70"
            >
              <td class="px-5 py-4 align-top">
                <p class="font-bold text-stone-900">{{ ev.title }}</p>
                <p class="mt-0.5 text-[11px] text-stone-500">
                  EO: {{ ev.organizerDisplay }} •
                  {{ ev.paidOrdersCount }} pesanan lunas
                </p>
              </td>
              <td class="px-5 py-4 align-top">
                <p class="inline-flex items-center gap-1 text-stone-700">
                  <Calendar class="h-3.5 w-3.5 text-stone-400" />
                  {{ formatDate(ev.endDatetime) }}
                </p>
                <p
                  :class="[
                    'mt-0.5 text-[11px] font-semibold',
                    isEventFinished(ev.endDatetime)
                      ? 'text-emerald-700'
                      : 'text-amber-700',
                  ]"
                >
                  {{
                    isEventFinished(ev.endDatetime)
                      ? "Jadwal selesai (Siap lepas)"
                      : "Acara belum selesai"
                  }}
                </p>
              </td>
              <td class="px-5 py-4 align-top font-bold text-amber-700">
                {{ formatRupiah(ev.heldAmount) }}
              </td>
              <td class="px-5 py-4 align-top font-bold text-emerald-800">
                {{ formatRupiah(ev.releasedAmount) }}
              </td>
              <td class="px-5 py-4 text-right align-top">
                <button
                  v-if="ev.heldAmount > 0"
                  type="button"
                  :disabled="releasingEventId === ev.id"
                  class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-1.5 font-semibold text-white hover:bg-emerald-900 disabled:opacity-50 transition-colors"
                  @click="releaseEventEscrow(ev)"
                >
                  <Loader2
                    v-if="releasingEventId === ev.id"
                    class="h-3.5 w-3.5 animate-spin"
                  />
                  <Unlock v-else class="h-3.5 w-3.5" />
                  Lepas Dana ke EO
                </button>
                <span v-else class="text-[11px] text-stone-400"
                  >Sudah dilepas</span
                >
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
