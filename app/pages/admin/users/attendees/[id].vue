<script setup lang="ts">
import {
  ArrowLeft,
  Mail,
  Phone,
  Calendar,
  MapPin,
  Ticket,
  QrCode,
  CheckCircle2,
  Clock,
  Ban,
  ChevronRight,
  ImageOff,
} from "@lucide/vue";

definePageMeta({
  layout: "admin",
  middleware: "admin",
});

interface AttendeeDetailResponse {
  user: {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    role: string;
    createdAt: string;
  };
  summary: {
    eventsCount: number;
    totalTickets: number;
    checkedInCount: number;
  };
  joinedEvents: Array<{
    eventId: number;
    title: string;
    bannerUrl: string | null;
    category: string;
    startDatetime: string;
    endDatetime: string;
    locationType: "offline" | "online";
    venueName: string | null;
    city: string | null;
    status: "draft" | "published" | "completed" | "cancelled";
    tickets: Array<{
      ticketId: number;
      ticketCode: string;
      attendeeName: string;
      ticketTypeName: string;
      ticketStatus: "valid" | "used" | "cancelled";
      checkedInAt: string | null;
      orderCode: string;
      escrowStatus: string;
    }>;
  }>;
}

const route = useRoute();
const userId = route.params.id;
const headers = useRequestHeaders(["cookie"]);

const { data } = await useFetch<AttendeeDetailResponse>(
  `/api/admin/users/attendees/${userId}`,
  { headers },
);

const statusLabelMap = {
  published: {
    label: "Tayang",
    classes: "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
  },
  draft: {
    label: "Draft",
    classes: "bg-stone-100 text-stone-700 ring-stone-400/30",
  },
  completed: {
    label: "Selesai",
    classes: "bg-sky-50 text-sky-800 ring-sky-600/20",
  },
  cancelled: {
    label: "Dibatalkan",
    classes: "bg-rose-50 text-rose-700 ring-rose-600/20",
  },
};

const formatDateTime = (iso: string) => {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
};

const getInitials = (name: string) => {
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("");
};
</script>

<template>
  <div v-if="data" class="space-y-6 pb-16">
    <!-- Back Link -->
    <div>
      <NuxtLink
        to="/admin/users/attendees"
        class="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900"
      >
        <ArrowLeft class="h-4 w-4" />
        Kembali ke Akun Peserta
      </NuxtLink>
    </div>

    <!-- Profil Peserta Card -->
    <div class="rounded-2xl border border-stone-200/90 bg-white p-6">
      <div
        class="flex flex-col justify-between gap-5 sm:flex-row sm:items-center"
      >
        <div class="flex items-center gap-4">
          <div
            class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-800 text-lg font-bold text-white"
          >
            {{ getInitials(data.user.name) }}
          </div>
          <div>
            <div class="flex items-center gap-2">
              <h1 class="text-xl font-bold text-stone-900">
                {{ data.user.name }}
              </h1>
              <span
                class="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800"
              >
                Peserta
              </span>
            </div>

            <div
              class="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-600"
            >
              <span class="inline-flex items-center gap-1.5">
                <Mail class="h-3.5 w-3.5 text-stone-400" />
                {{ data.user.email }}
              </span>
              <span class="inline-flex items-center gap-1.5">
                <Phone class="h-3.5 w-3.5 text-stone-400" />
                {{ data.user.phone || "Belum diisi" }}
              </span>
              <span class="inline-flex items-center gap-1.5 text-stone-500">
                <Calendar class="h-3.5 w-3.5 text-stone-400" />
                Terdaftar {{ formatDateTime(data.user.createdAt) }}
              </span>
            </div>
          </div>
        </div>

        <!-- Ringkasan Statistik Peserta -->
        <div
          class="flex shrink-0 items-center gap-4 rounded-xl border border-stone-200/80 bg-stone-50/70 px-4 py-3 text-xs"
        >
          <div>
            <p class="text-[11px] text-stone-500">Acara Diikuti</p>
            <p class="font-extrabold text-stone-900">
              {{ data.summary.eventsCount }}
            </p>
          </div>
          <div class="h-7 w-px bg-stone-200" />
          <div>
            <p class="text-[11px] text-stone-500">Total Tiket</p>
            <p class="font-extrabold text-stone-900">
              {{ data.summary.totalTickets }}
            </p>
          </div>
          <div class="h-7 w-px bg-stone-200" />
          <div>
            <p class="text-[11px] text-stone-500">Check-in</p>
            <p class="font-extrabold text-emerald-800">
              {{ data.summary.checkedInCount }}
            </p>
          </div>
        </div>
      </div>
    </div>

    <!-- Daftar Acara yang Diikuti (Clickable -> /admin/events/[id]) -->
    <div class="space-y-3.5">
      <div class="flex items-center justify-between">
        <h2 class="text-base font-bold text-stone-900">Acara yang Diikuti</h2>
        <span class="text-xs text-stone-500"
          >Klik acara untuk membuka detail & moderasi</span
        >
      </div>

      <div
        v-if="data.joinedEvents.length === 0"
        class="rounded-2xl border border-dashed border-stone-300 bg-white py-14 text-center text-xs text-stone-500"
      >
        Peserta ini belum mengikuti acara apa pun.
      </div>

      <div v-else class="space-y-4">
        <NuxtLink
          v-for="ev in data.joinedEvents"
          :key="ev.eventId"
          :to="`/admin/events/${ev.eventId}`"
          class="group block overflow-hidden rounded-2xl border border-stone-200/90 bg-white transition-all hover:-translate-y-0.5 hover:border-emerald-700/80 hover:shadow-md"
        >
          <div class="flex flex-col sm:flex-row">
            <!-- Thumbnail Acara -->
            <div
              class="relative h-36 w-full shrink-0 bg-stone-100 sm:h-auto sm:w-48"
            >
              <img
                v-if="ev.bannerUrl"
                :src="ev.bannerUrl"
                :alt="ev.title"
                class="h-full w-full object-cover"
              />
              <div
                v-else
                class="flex h-full w-full items-center justify-center text-stone-400"
              >
                <ImageOff class="h-6 w-6" />
              </div>
            </div>

            <!-- Info Acara & Tiket yang Dibeli -->
            <div class="flex flex-1 flex-col justify-between p-5">
              <div>
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <span
                      :class="[
                        'rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1',
                        statusLabelMap[ev.status].classes,
                      ]"
                    >
                      {{ statusLabelMap[ev.status].label }}
                    </span>
                    <span
                      class="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600"
                    >
                      {{ ev.category }}
                    </span>
                  </div>

                  <span
                    class="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 group-hover:translate-x-0.5 transition-transform"
                  >
                    Detail Acara
                    <ChevronRight class="h-4 w-4" />
                  </span>
                </div>

                <h3
                  class="mt-2 text-base font-bold text-stone-900 group-hover:text-emerald-900"
                >
                  {{ ev.title }}
                </h3>

                <div
                  class="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500"
                >
                  <span class="inline-flex items-center gap-1">
                    <Calendar class="h-3.5 w-3.5 text-emerald-800" />
                    {{ formatDateTime(ev.startDatetime) }} WIB
                  </span>
                  <span class="inline-flex items-center gap-1">
                    <MapPin class="h-3.5 w-3.5 text-emerald-800" />
                    {{
                      ev.locationType === "online"
                        ? "Online Event"
                        : [ev.venueName, ev.city].filter(Boolean).join(", ") ||
                          "-"
                    }}
                  </span>
                </div>
              </div>

              <!-- Daftar E-Ticket Peserta pada Acara Ini -->
              <div
                class="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-3"
              >
                <div
                  v-for="t in ev.tickets"
                  :key="t.ticketId"
                  class="inline-flex items-center gap-2 rounded-xl border border-stone-200/80 bg-stone-50/80 px-3 py-1.5 text-[11px]"
                >
                  <QrCode class="h-3.5 w-3.5 text-emerald-800" />
                  <span class="font-mono font-bold text-stone-900">{{
                    t.ticketCode
                  }}</span>
                  <span class="text-stone-400">•</span>
                  <span class="font-medium text-stone-700">{{
                    t.ticketTypeName
                  }}</span>

                  <span
                    v-if="t.ticketStatus === 'used'"
                    class="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800"
                  >
                    <CheckCircle2 class="h-2.5 w-2.5" />
                    Hadir
                  </span>
                  <span
                    v-else-if="t.ticketStatus === 'valid'"
                    class="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800"
                  >
                    <Clock class="h-2.5 w-2.5" />
                    Valid
                  </span>
                  <span
                    v-else
                    class="inline-flex items-center gap-0.5 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700"
                  >
                    <Ban class="h-2.5 w-2.5" />
                    Batal
                  </span>
                </div>
              </div>
            </div>
          </div>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
