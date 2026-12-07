<script setup lang="ts">
import {
  Plus,
  Search,
  CalendarX2,
  Clock,
  MapPin,
  SquarePen,
  Image as ImageIcon,
} from "@lucide/vue";
import { EVENT_CATEGORIES, type EventCategory } from "#shared/constants/event";

definePageMeta({
  layout: "organizer",
  middleware: "organizer",
});

type EventStatus = "draft" | "published" | "completed" | "cancelled";

interface OrganizerEventItem {
  id: number;
  title: string;
  slug: string;
  bannerUrl: string | null;
  category: EventCategory;
  startDatetime: string;
  locationType: "offline" | "online";
  venueName: string | null;
  city: string | null;
  status: EventStatus;
  ticketsSold: number;
  totalQuota: number;
  grossRevenue: number;
}

// Ambil data langsung dari database MySQL
const { data: events, pending } = await useFetch<OrganizerEventItem[]>(
  "/api/organizer/events",
  {
    default: () => [],
  },
);

const searchQuery = ref("");
const activeTab = ref<"all" | EventStatus>("all");

const tabs: { label: string; value: "all" | EventStatus }[] = [
  { label: "Semua Acara", value: "all" },
  { label: "Tayang", value: "published" },
  { label: "Draft", value: "draft" },
  { label: "Selesai", value: "completed" },
  { label: "Dibatalkan", value: "cancelled" },
];

const filteredEvents = computed(() => {
  return events.value.filter((item) => {
    const matchTab =
      activeTab.value === "all" || item.status === activeTab.value;
    const keyword = searchQuery.value.toLowerCase().trim();
    const matchSearch =
      !keyword ||
      item.title.toLowerCase().includes(keyword) ||
      (item.city && item.city.toLowerCase().includes(keyword)) ||
      (item.venueName && item.venueName.toLowerCase().includes(keyword));

    return matchTab && matchSearch;
  });
});

const getCategoryLabel = (val: EventCategory) => {
  return EVENT_CATEGORIES.find((c) => c.value === val)?.label ?? val;
};

const statusConfig: Record<EventStatus, { label: string; classes: string }> = {
  published: {
    label: "Tayang",
    classes: "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
  },
  draft: {
    label: "Draft",
    classes: "bg-amber-50 text-amber-800 ring-amber-600/20",
  },
  completed: {
    label: "Selesai",
    classes: "bg-stone-100 text-stone-700 ring-stone-500/20",
  },
  cancelled: {
    label: "Dibatalkan",
    classes: "bg-rose-50 text-rose-700 ring-rose-600/20",
  },
};

const formatDate = (iso: string) => {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
};

const formatRupiah = (amount: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
};

const soldPercentage = (sold: number, total: number) => {
  if (!total) return 0;
  return Math.min(100, Math.round((sold / total) * 100));
};
</script>

<template>
  <div class="space-y-6">
    <!-- Page Header & Primary CTA -->
    <div
      class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <h1 class="text-2xl font-bold tracking-tight text-stone-900">
          Acara Saya
        </h1>
        <p class="mt-1 text-sm text-stone-500">
          Kelola jadwal acara, pantau kuota tiket terjual, dan atur status
          publikasi.
        </p>
      </div>

      <NuxtLink
        to="/organizer/events/create"
        class="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-900 transition-colors"
      >
        <Plus class="h-4 w-4" :stroke-width="2.5" />
        Buat Acara Baru
      </NuxtLink>
    </div>

    <!-- Filter Tabs & Search Bar -->
    <div
      class="flex flex-col gap-3 border-b border-stone-200 pb-4 md:flex-row md:items-center md:justify-between"
    >
      <!-- Status Filter Pills -->
      <div class="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
        <button
          v-for="tab in tabs"
          :key="tab.value"
          type="button"
          :class="[
            'rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors',
            activeTab === tab.value
              ? 'bg-stone-900 text-white'
              : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-100',
          ]"
          @click="activeTab = tab.value"
        >
          {{ tab.label }}
        </button>
      </div>

      <!-- Search Input -->
      <div class="relative w-full md:w-72">
        <Search
          class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
        />
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Cari nama acara atau kota..."
          class="w-full rounded-xl border border-stone-200 bg-white py-2 pl-9 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
        />
      </div>
    </div>

    <!-- Loading Skeleton -->
    <div
      v-if="pending"
      class="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3"
    >
      <div
        v-for="n in 3"
        :key="n"
        class="flex flex-col overflow-hidden rounded-2xl border border-stone-200/80 bg-white"
      >
        <div class="aspect-video w-full animate-pulse bg-stone-200/70" />
        <div class="space-y-3 p-5">
          <div class="h-5 w-3/4 animate-pulse rounded bg-stone-200/70" />
          <div class="h-4 w-1/2 animate-pulse rounded bg-stone-100" />
          <div class="h-4 w-2/3 animate-pulse rounded bg-stone-100" />
          <div class="pt-4">
            <div class="h-2 w-full animate-pulse rounded-full bg-stone-100" />
          </div>
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div
      v-else-if="filteredEvents.length === 0"
      class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-16 text-center"
    >
      <div
        class="flex h-12 w-12 items-center justify-center rounded-full bg-stone-100 text-stone-500"
      >
        <CalendarX2 class="h-6 w-6" :stroke-width="1.8" />
      </div>
      <h3 class="mt-4 text-base font-semibold text-stone-900">
        Belum ada acara ditemukan
      </h3>
      <p class="mt-1 max-w-sm text-sm text-stone-500">
        {{
          events.length === 0
            ? "Kamu belum membuat acara apa pun. Mulai buat acara pertamamu untuk mulai menjual tiket."
            : "Coba ubah filter status atau kata kunci pencarian kamu."
        }}
      </p>
      <NuxtLink
        to="/organizer/events/create"
        class="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 transition-colors"
      >
        <Plus class="h-4 w-4" />
        Buat Acara Baru
      </NuxtLink>
    </div>

    <!-- Events Grid -->
    <div v-else class="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
      <article
        v-for="event in filteredEvents"
        :key="event.id"
        class="group flex flex-col overflow-hidden rounded-2xl border border-stone-200/90 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-md"
      >
        <!-- Banner 16:9 -->
        <div class="relative aspect-video w-full overflow-hidden bg-stone-100">
          <img
            v-if="event.bannerUrl"
            :src="event.bannerUrl"
            :alt="event.title"
            class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          <div
            v-else
            class="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-stone-100 to-stone-200/70 text-stone-400"
          >
            <ImageIcon class="h-6 w-6" :stroke-width="1.6" />
            <span class="text-[11px] font-medium">Banner belum diunggah</span>
          </div>

          <!-- Status Badge (Top Left) -->
          <span
            :class="[
              'absolute left-3 top-3 inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold ring-1 backdrop-blur-sm',
              statusConfig[event.status].classes,
            ]"
          >
            {{ statusConfig[event.status].label }}
          </span>

          <!-- Category Tag (Bottom Left) -->
          <span
            class="absolute bottom-3 left-3 rounded-md bg-stone-900/75 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm"
          >
            {{ getCategoryLabel(event.category) }}
          </span>
        </div>

        <!-- Card Body -->
        <div class="flex flex-1 flex-col p-5">
          <h2
            class="line-clamp-2 text-base font-bold leading-snug text-stone-900 group-hover:text-emerald-800 transition-colors"
          >
            <NuxtLink :to="`/organizer/events/${event.id}`">
              {{ event.title }}
            </NuxtLink>
          </h2>

          <!-- Date & Location Meta -->
          <div class="mt-3 space-y-1.5 text-xs text-stone-500">
            <div class="flex items-center gap-2">
              <Clock
                class="h-4 w-4 shrink-0 text-stone-400"
                :stroke-width="1.8"
              />
              <span>{{ formatDate(event.startDatetime) }} WIB</span>
            </div>

            <div class="flex items-center gap-2">
              <MapPin
                class="h-4 w-4 shrink-0 text-stone-400"
                :stroke-width="1.8"
              />
              <span class="truncate">
                {{
                  event.locationType === "online"
                    ? event.venueName || "Online Event"
                    : event.venueName
                      ? `${event.venueName}${event.city ? `, ${event.city}` : ""}`
                      : "Lokasi belum ditentukan"
                }}
              </span>
            </div>
          </div>

          <!-- Ticket Quota & Revenue Progress -->
          <div class="mt-5 border-t border-stone-100 pt-4">
            <div class="flex items-center justify-between text-xs">
              <span class="text-stone-500">
                Tiket Terjual:
                <strong class="text-stone-900">{{ event.ticketsSold }}</strong
                >/{{ event.totalQuota }}
              </span>
              <span class="font-semibold text-emerald-800">
                {{ formatRupiah(event.grossRevenue) }}
              </span>
            </div>

            <div
              class="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-stone-100"
            >
              <div
                class="h-full rounded-full bg-emerald-700 transition-all duration-300"
                :style="{
                  width: `${soldPercentage(event.ticketsSold, event.totalQuota)}%`,
                }"
              />
            </div>
          </div>

          <!-- Card Footer Actions -->
          <div class="mt-5 flex items-center gap-2 pt-1">
            <NuxtLink
              :to="`/organizer/events/${event.id}`"
              class="flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-center text-xs font-semibold text-stone-800 hover:bg-stone-100 transition-colors"
            >
              Kelola Acara
            </NuxtLink>
            <NuxtLink
              :to="`/organizer/events/${event.id}/edit`"
              class="rounded-xl border border-stone-200 p-2 text-stone-500 hover:bg-stone-50 hover:text-stone-900 transition-colors"
              title="Edit detail acara"
            >
              <SquarePen class="h-4 w-4" :stroke-width="1.8" />
            </NuxtLink>
          </div>
        </div>
      </article>
    </div>
  </div>
</template>
