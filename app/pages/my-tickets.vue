<script setup lang="ts">
import {
  QrCode,
  Compass,
  Calendar,
  MapPin,
  ShieldCheck,
  Ticket,
  Ban,
} from "@lucide/vue";

definePageMeta({
  layout: "attendee",
  middleware: "attendee",
});

interface MyTicketItem {
  id: number;
  ticketCode: string;
  attendeeName: string;
  status: "valid" | "used" | "cancelled";
  orderCode: string;
  escrowStatus: string;
  ticketTypeName: string;
  eventTitle: string;
  eventStart: string;
  eventEnd: string;
  locationType: "offline" | "online";
  venueName: string | null;
  city: string | null;
}

const headers = useRequestHeaders(["cookie"]);
const { data: myTickets } = await useFetch<MyTicketItem[]>("/api/my/tickets", {
  headers,
  default: () => [],
});

const activeTab = ref<"active" | "past">("active");

const displayedTickets = computed(() => {
  const now = new Date();
  return myTickets.value.filter((t) => {
    const isPast =
      t.status === "used" ||
      t.status === "cancelled" ||
      new Date(t.eventEnd) < now;
    return activeTab.value === "active" ? !isPast : isPast;
  });
});

const formatDate = (iso: string) => {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
};

const getQrUrl = (code: string) => {
  return `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(code)}`;
};
</script>

<template>
  <div class="space-y-4 p-4">
    <div>
      <h1 class="text-lg font-bold text-stone-900">Tiketku</h1>
      <p class="text-xs text-stone-500">
        Tunjukkan QR Code saat registrasi ulang di lokasi.
      </p>
    </div>

    <div
      class="grid grid-cols-2 rounded-xl bg-stone-200/70 p-1 text-xs font-semibold"
    >
      <button
        type="button"
        :class="[
          'rounded-lg py-2 transition-colors',
          activeTab === 'active'
            ? 'bg-white text-emerald-900 shadow-2xs'
            : 'text-stone-600',
        ]"
        @click="activeTab = 'active'"
      >
        Tiket Aktif
      </button>
      <button
        type="button"
        :class="[
          'rounded-lg py-2 transition-colors',
          activeTab === 'past'
            ? 'bg-white text-emerald-900 shadow-2xs'
            : 'text-stone-600',
        ]"
        @click="activeTab = 'past'"
      >
        Riwayat
      </button>
    </div>

    <div
      v-if="displayedTickets.length === 0"
      class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white px-5 py-14 text-center"
    >
      <div
        class="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-800"
      >
        <QrCode class="h-6 w-6" />
      </div>
      <h2 class="mt-3 text-sm font-bold text-stone-900">
        {{
          activeTab === "active"
            ? "Belum ada tiket aktif"
            : "Belum ada riwayat acara"
        }}
      </h2>
      <p class="mt-1 max-w-xs text-xs text-stone-500">
        E-ticket akan muncul otomatis di sini setelah pembayaran terkonfirmasi.
      </p>
      <NuxtLink
        to="/explore"
        class="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white"
      >
        <Compass class="h-4 w-4" />
        Cari Acara Sekarang
      </NuxtLink>
    </div>

    <div v-else class="space-y-4">
      <div
        v-for="ticket in displayedTickets"
        :key="ticket.id"
        class="overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-xs"
      >
        <div
          :class="[
            'p-4 text-white',
            ticket.status === 'cancelled' ? 'bg-stone-700' : 'bg-emerald-950',
          ]"
        >
          <div class="flex items-center justify-between text-[11px]">
            <span
              :class="[
                'inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-bold uppercase tracking-wider',
                ticket.status === 'cancelled'
                  ? 'bg-rose-600/90 text-white'
                  : 'bg-emerald-800/80 text-emerald-100',
              ]"
            >
              <Ticket class="h-3 w-3" />
              {{ ticket.ticketTypeName }}
            </span>
            <span class="font-mono text-white/75">{{ ticket.orderCode }}</span>
          </div>

          <h2 class="mt-2.5 text-base font-bold leading-snug">
            {{ ticket.eventTitle }}
          </h2>

          <div class="mt-2.5 space-y-1 text-xs text-white/80">
            <div class="flex items-center gap-1.5">
              <Calendar class="h-3.5 w-3.5 shrink-0 text-emerald-300" />
              <span>{{ formatDate(ticket.eventStart) }} WIB</span>
            </div>
            <div class="flex items-center gap-1.5">
              <MapPin class="h-3.5 w-3.5 shrink-0 text-emerald-300" />
              <span>
                {{
                  ticket.locationType === "online"
                    ? "Online Event"
                    : `${ticket.venueName || ""}${ticket.city ? `, ${ticket.city}` : ""}`
                }}
              </span>
            </div>
          </div>
        </div>

        <div class="relative flex items-center bg-white">
          <div
            class="h-5 w-5 -ml-2.5 shrink-0 rounded-full border border-stone-200/90 bg-stone-50"
          />
          <div class="w-full border-t-2 border-dashed border-stone-200" />
          <div
            class="h-5 w-5 -mr-2.5 shrink-0 rounded-full border border-stone-200/90 bg-stone-50"
          />
        </div>

        <div class="flex flex-col items-center p-5 text-center">
          <div
            class="relative rounded-2xl border border-stone-200 bg-white p-3 shadow-2xs"
          >
            <img
              :src="getQrUrl(ticket.ticketCode)"
              :alt="ticket.ticketCode"
              :class="[
                'h-40 w-40 object-contain transition-opacity',
                ticket.status === 'cancelled' && 'opacity-20 grayscale',
              ]"
            />
            <div
              v-if="ticket.status === 'cancelled'"
              class="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-white/70 px-3 text-rose-700"
            >
              <Ban class="h-7 w-7" />
              <span class="mt-1 text-xs font-extrabold uppercase tracking-wide">
                Tiket Dibatalkan
              </span>
            </div>
          </div>

          <p
            :class="[
              'mt-3 font-mono text-sm font-extrabold tracking-widest',
              ticket.status === 'cancelled'
                ? 'text-stone-400 line-through'
                : 'text-stone-900',
            ]"
          >
            {{ ticket.ticketCode }}
          </p>
          <p class="mt-0.5 text-xs text-stone-500">
            Pemegang:
            <strong class="text-stone-800">{{ ticket.attendeeName }}</strong>
          </p>

          <div
            v-if="ticket.status === 'cancelled'"
            class="mt-3 inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-[11px] font-semibold text-rose-700"
          >
            <Ban class="h-3.5 w-3.5" />
            Dibatalkan (Dana Di-refund)
          </div>
          <div
            v-else-if="ticket.escrowStatus === 'held'"
            class="mt-3 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-800"
          >
            <ShieldCheck class="h-3.5 w-3.5 text-emerald-700" />
            Dana Aman di Rekber
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
