<script setup lang="ts">
import {
  Search,
  Clock,
  MapPin,
  Ticket,
  CalendarX2,
  Sparkles,
} from "@lucide/vue";
import { EVENT_CATEGORIES, type EventCategory } from "#shared/constants/event";

definePageMeta({
  layout: "attendee",
  middleware: "attendee",
});

interface PublicEventItem {
  id: number;
  title: string;
  slug: string;
  bannerUrl: string | null;
  category: EventCategory;
  startDatetime: string;
  locationType: "offline" | "online";
  venueName: string | null;
  city: string | null;
  organizerName: string | null;
  startingPrice: number;
  totalQuota: number;
}

const { data: authData } = await useFetch<{
  user: { id: number; name: string; email: string; role: string } | null;
}>("/api/auth/me");

const { data: events, pending } = await useFetch<PublicEventItem[]>(
  "/api/events",
  {
    default: () => [],
  },
);

const searchQuery = ref("");
const selectedCategory = ref<"all" | EventCategory>("all");

const firstName = computed(() => {
  const full = authData.value?.user?.name || "Teman Hivent";
  return full.split(" ")[0];
});

const filteredEvents = computed(() => {
  return events.value.filter((item) => {
    const matchCategory =
      selectedCategory.value === "all" ||
      item.category === selectedCategory.value;
    const keyword = searchQuery.value.toLowerCase().trim();
    const matchSearch =
      !keyword ||
      item.title.toLowerCase().includes(keyword) ||
      (item.city && item.city.toLowerCase().includes(keyword)) ||
      (item.venueName && item.venueName.toLowerCase().includes(keyword));

    return matchCategory && matchSearch;
  });
});

const getCategoryLabel = (val: EventCategory) => {
  return EVENT_CATEGORIES.find((c) => c.value === val)?.label ?? val;
};

const formatDate = (iso: string) => {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
};

const formatRupiah = (amount: number) => {
  if (!amount || amount <= 0) return "Gratis";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
};
</script>

<template>
  <div class="space-y-5 p-4">
    <!-- Greeting & Search Header Card -->
    <div class="rounded-2xl bg-emerald-950 p-4 text-white shadow-xs">
      <p class="text-xs text-emerald-200/90">Halo, {{ firstName }} 👋</p>
      <h1 class="mt-0.5 text-lg font-bold tracking-tight">
        Mau ikutan acara apa minggu ini?
      </h1>

      <div class="relative mt-3.5">
        <Search
          class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
        />
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Cari nama acara atau kota..."
          class="w-full rounded-xl bg-white py-2.5 pl-10 pr-3.5 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none"
        />
      </div>
    </div>

    <!-- Horizontal Category Chips -->
    <div class="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
      <button
        type="button"
        :class="[
          'rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors',
          selectedCategory === 'all'
            ? 'bg-emerald-800 text-white'
            : 'border border-stone-200 bg-white text-stone-600 hover:bg-stone-100',
        ]"
        @click="selectedCategory = 'all'"
      >
        Semua
      </button>

      <button
        v-for="cat in EVENT_CATEGORIES"
        :key="cat.value"
        type="button"
        :class="[
          'rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors',
          selectedCategory === cat.value
            ? 'bg-emerald-800 text-white'
            : 'border border-stone-200 bg-white text-stone-600 hover:bg-stone-100',
        ]"
        @click="selectedCategory = cat.value"
      >
        {{ cat.label }}
      </button>
    </div>

    <!-- Section Title -->
    <div class="flex items-center justify-between">
      <h2 class="text-sm font-bold text-stone-900">Acara Tersedia</h2>
      <span class="text-[11px] font-medium text-stone-500"
        >{{ filteredEvents.length }} acara</span
      >
    </div>

    <!-- Loading Skeleton -->
    <div v-if="pending" class="space-y-3.5">
      <div
        v-for="n in 3"
        :key="n"
        class="overflow-hidden rounded-2xl border border-stone-200/80 bg-white p-3"
      >
        <div
          class="aspect-video w-full animate-pulse rounded-xl bg-stone-200/70"
        />
        <div class="mt-3 space-y-2">
          <div class="h-4 w-3/4 animate-pulse rounded bg-stone-200/70" />
          <div class="h-3 w-1/2 animate-pulse rounded bg-stone-100" />
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div
      v-else-if="filteredEvents.length === 0"
      class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white px-5 py-12 text-center"
    >
      <CalendarX2 class="h-8 w-8 text-stone-400" />
      <p class="mt-3 text-sm font-semibold text-stone-900">
        Acara tidak ditemukan
      </p>
      <p class="mt-1 text-xs text-stone-500">
        Coba ganti kata kunci atau pilih kategori lain.
      </p>
    </div>

    <!-- App-Style Event Feed Cards -->
    <div v-else class="space-y-4">
      <NuxtLink
        v-for="event in filteredEvents"
        :key="event.id"
        :to="`/events/${event.slug}`"
        class="block overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-2xs active:scale-[0.99] transition-transform"
      >
        <div class="relative aspect-video w-full bg-stone-100">
          <img
            v-if="event.bannerUrl"
            :src="event.bannerUrl"
            :alt="event.title"
            class="h-full w-full object-cover"
          />
          <div
            v-else
            class="flex h-full w-full flex-col items-center justify-center gap-1 bg-gradient-to-br from-emerald-950 to-emerald-800 text-emerald-100/80"
          >
            <Ticket class="h-6 w-6" />
            <span class="text-[11px] font-semibold">HIVENT EVENT</span>
          </div>

          <span
            class="absolute left-2.5 top-2.5 rounded-lg bg-stone-900/80 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs"
          >
            {{ getCategoryLabel(event.category) }}
          </span>
        </div>

        <div class="p-4">
          <h3
            class="line-clamp-2 text-sm font-bold leading-snug text-stone-900"
          >
            {{ event.title }}
          </h3>

          <div class="mt-2.5 space-y-1 text-xs text-stone-500">
            <div class="flex items-center gap-1.5">
              <Clock class="h-3.5 w-3.5 shrink-0 text-emerald-800" />
              <span>{{ formatDate(event.startDatetime) }} WIB</span>
            </div>
            <div class="flex items-center gap-1.5">
              <MapPin class="h-3.5 w-3.5 shrink-0 text-emerald-800" />
              <span class="truncate">
                {{
                  event.locationType === "online"
                    ? "Online Event"
                    : `${event.venueName || ""}${event.city ? `, ${event.city}` : ""}`
                }}
              </span>
            </div>
          </div>

          <div
            class="mt-3.5 flex items-center justify-between border-t border-stone-100 pt-3"
          >
            <div>
              <span class="block text-[10px] text-stone-400">Harga mulai</span>
              <span class="text-sm font-extrabold text-emerald-800">
                {{ formatRupiah(event.startingPrice) }}
              </span>
            </div>

            <span
              class="rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white"
            >
              Pesan Tiket
            </span>
          </div>
        </div>
      </NuxtLink>
    </div>
  </div>
</template>
