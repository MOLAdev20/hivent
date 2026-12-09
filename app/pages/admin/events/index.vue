<script setup lang="ts">
import {
  Search,
  SlidersHorizontal,
  Calendar,
  MapPin,
  X,
  ImageOff,
  RotateCcw,
} from "@lucide/vue";

definePageMeta({
  layout: "admin",
  middleware: "admin",
});

type EventStatus = "draft" | "published" | "completed" | "cancelled";

interface AdminEventCard {
  id: number;
  title: string;
  slug: string;
  bannerUrl: string | null;
  category: string;
  startDatetime: string;
  endDatetime: string;
  locationType: "offline" | "online";
  venueName: string | null;
  city: string | null;
  status: EventStatus;
  organizerDisplay: string;
}

interface AdminEventsResponse {
  counts: {
    all: number;
    published: number;
    draft: number;
    completed: number;
    cancelled: number;
  };
  events: AdminEventCard[];
}

const headers = useRequestHeaders(["cookie"]);
const { data } = await useFetch<AdminEventsResponse>("/api/admin/events", {
  headers,
});

// State filter aktif
const selectedStatus = ref<"all" | EventStatus>("all");
const keyword = ref("");
const locationQuery = ref("");
const dateFrom = ref("");
const dateTo = ref("");

// State modal filter lanjutan
const isFilterModalOpen = ref(false);
const draftFilter = reactive({
  status: "all" as "all" | EventStatus,
  keyword: "",
  location: "",
  dateFrom: "",
  dateTo: "",
});

const openFilterModal = () => {
  draftFilter.status = selectedStatus.value;
  draftFilter.keyword = keyword.value;
  draftFilter.location = locationQuery.value;
  draftFilter.dateFrom = dateFrom.value;
  draftFilter.dateTo = dateTo.value;
  isFilterModalOpen.value = true;
};

const applyAdvancedFilter = () => {
  selectedStatus.value = draftFilter.status;
  keyword.value = draftFilter.keyword;
  locationQuery.value = draftFilter.location;
  dateFrom.value = draftFilter.dateFrom;
  dateTo.value = draftFilter.dateTo;
  isFilterModalOpen.value = false;
};

const resetAllFilters = () => {
  selectedStatus.value = "all";
  keyword.value = "";
  locationQuery.value = "";
  dateFrom.value = "";
  dateTo.value = "";
  draftFilter.status = "all";
  draftFilter.keyword = "";
  draftFilter.location = "";
  draftFilter.dateFrom = "";
  draftFilter.dateTo = "";
  isFilterModalOpen.value = false;
};

const activeFilterCount = computed(() => {
  let count = 0;
  if (selectedStatus.value !== "all") count++;
  if (locationQuery.value.trim()) count++;
  if (dateFrom.value) count++;
  if (dateTo.value) count++;
  return count;
});

const scoreCards = computed(() => [
  {
    key: "all" as const,
    label: "Semua Acara",
    value: data.value?.counts.all ?? 0,
    accent: "text-stone-900",
  },
  {
    key: "published" as const,
    label: "Tayang",
    value: data.value?.counts.published ?? 0,
    accent: "text-emerald-800",
  },
  {
    key: "draft" as const,
    label: "Draft",
    value: data.value?.counts.draft ?? 0,
    accent: "text-stone-700",
  },
  {
    key: "completed" as const,
    label: "Selesai",
    value: data.value?.counts.completed ?? 0,
    accent: "text-sky-800",
  },
  {
    key: "cancelled" as const,
    label: "Dibatalkan",
    value: data.value?.counts.cancelled ?? 0,
    accent: "text-rose-700",
  },
]);

const filteredEvents = computed(() => {
  const list = data.value?.events ?? [];
  return list.filter((ev) => {
    // 1. Filter status
    if (selectedStatus.value !== "all" && ev.status !== selectedStatus.value) {
      return false;
    }

    // 2. Filter keyword judul
    const kw = keyword.value.toLowerCase().trim();
    if (kw && !ev.title.toLowerCase().includes(kw)) {
      return false;
    }

    // 3. Filter lokasi
    const loc = locationQuery.value.toLowerCase().trim();
    if (loc) {
      const locationText =
        ev.locationType === "online"
          ? "online"
          : `${ev.city || ""} ${ev.venueName || ""}`.toLowerCase();
      if (!locationText.includes(loc)) return false;
    }

    // 4. Filter rentang waktu acara
    const eventTime = new Date(ev.startDatetime).getTime();
    if (dateFrom.value) {
      const fromTime = new Date(`${dateFrom.value}T00:00:00`).getTime();
      if (eventTime < fromTime) return false;
    }
    if (dateTo.value) {
      const toTime = new Date(`${dateTo.value}T23:59:59`).getTime();
      if (eventTime > toTime) return false;
    }

    return true;
  });
});

const statusBadgeMap: Record<EventStatus, { label: string; classes: string }> =
  {
    published: {
      label: "Tayang",
      classes: "bg-emerald-900/90 text-white ring-emerald-500/30",
    },
    draft: {
      label: "Draft",
      classes: "bg-stone-800/85 text-stone-100 ring-stone-400/30",
    },
    completed: {
      label: "Selesai",
      classes: "bg-sky-900/90 text-white ring-sky-400/30",
    },
    cancelled: {
      label: "Dibatalkan",
      classes: "bg-rose-800/90 text-white ring-rose-400/30",
    },
  };

const formatShortDate = (iso: string) => {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
};

const getLocationLabel = (ev: AdminEventCard) => {
  if (ev.locationType === "online") return "Online Event";
  return ev.city || ev.venueName || "Lokasi Offline";
};
</script>

<template>
  <div class="space-y-6 pb-16">
    <!-- Header -->
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-stone-900">
        Daftar Acara
      </h1>
    </div>

    <!-- Clickable Score Cards -->
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-5">
      <button
        v-for="card in scoreCards"
        :key="card.key"
        type="button"
        :class="[
          'rounded-2xl border p-4 text-left transition-all',
          selectedStatus === card.key
            ? 'border-emerald-800 bg-emerald-950/[0.03] ring-1 ring-emerald-800'
            : 'border-stone-200/90 bg-white hover:border-stone-300',
        ]"
        @click="selectedStatus = card.key"
      >
        <p class="text-xs font-medium text-stone-500">{{ card.label }}</p>
        <p
          :class="[
            'mt-1.5 text-2xl font-extrabold tracking-tight',
            card.accent,
          ]"
        >
          {{ card.value }}
        </p>
      </button>
    </div>

    <!-- Search & Filter Trigger Bar -->
    <div
      class="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div class="relative flex-1 sm:max-w-sm">
        <Search
          class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
        />
        <input
          v-model="keyword"
          type="text"
          placeholder="Cari nama acara..."
          class="w-full rounded-xl border border-stone-200 bg-white py-2.5 pl-10 pr-4 text-xs text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none"
        />
      </div>

      <div class="flex items-center gap-2">
        <button
          v-if="activeFilterCount > 0 || keyword"
          type="button"
          class="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-xs font-medium text-stone-600 hover:bg-stone-50"
          @click="resetAllFilters"
        >
          <RotateCcw class="h-3.5 w-3.5" />
          Reset
        </button>

        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-xs font-semibold text-stone-800 hover:bg-stone-50 transition-colors"
          @click="openFilterModal"
        >
          <SlidersHorizontal class="h-4 w-4 text-emerald-800" />
          <span>Filter</span>
          <span
            v-if="activeFilterCount > 0"
            class="flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-800 px-1 text-[10px] font-bold text-white"
          >
            {{ activeFilterCount }}
          </span>
        </button>
      </div>
    </div>

    <!-- Empty State -->
    <div
      v-if="filteredEvents.length === 0"
      class="rounded-2xl border border-dashed border-stone-300 bg-white py-16 text-center"
    >
      <p class="text-sm font-semibold text-stone-800">
        Tidak ada acara ditemukan
      </p>
      <button
        type="button"
        class="mt-2 text-xs font-semibold text-emerald-800 hover:underline"
        @click="resetAllFilters"
      >
        Tampilkan semua acara
      </button>
    </div>

    <!-- 4-Column Compact Event Grid -->
    <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <NuxtLink
        v-for="ev in filteredEvents"
        :key="ev.id"
        :to="`/admin/events/${ev.id}`"
        class="group overflow-hidden rounded-2xl border border-stone-200/90 bg-white transition-all hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-md"
      >
        <!-- Compact Banner + Top-Right Status Badge -->
        <div class="relative h-32 w-full overflow-hidden bg-stone-100">
          <img
            v-if="ev.bannerUrl"
            :src="ev.bannerUrl"
            :alt="ev.title"
            class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          <div
            v-else
            class="flex h-full w-full items-center justify-center text-stone-400"
          >
            <ImageOff class="h-6 w-6" />
          </div>

          <!-- Status Badge Top Right -->
          <span
            :class="[
              'absolute right-2.5 top-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wide shadow-xs backdrop-blur-xs ring-1',
              statusBadgeMap[ev.status].classes,
            ]"
          >
            {{ statusBadgeMap[ev.status].label }}
          </span>
        </div>

        <!-- Minimal Card Body: Title, Time, Location -->
        <div class="space-y-2 p-3.5">
          <h2
            class="line-clamp-2 text-sm font-bold leading-snug text-stone-900 group-hover:text-emerald-800 transition-colors"
          >
            {{ ev.title }}
          </h2>

          <div class="space-y-1 text-[11px] text-stone-500">
            <div class="flex items-center gap-1.5">
              <Calendar class="h-3.5 w-3.5 shrink-0 text-stone-400" />
              <span class="truncate">{{
                formatShortDate(ev.startDatetime)
              }}</span>
            </div>

            <div class="flex items-center gap-1.5">
              <MapPin class="h-3.5 w-3.5 shrink-0 text-stone-400" />
              <span class="truncate">{{ getLocationLabel(ev) }}</span>
            </div>
          </div>
        </div>
      </NuxtLink>
    </div>

    <!-- Modal Filter Lanjutan -->
    <Teleport to="body">
      <div
        v-if="isFilterModalOpen"
        class="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-xs"
        @click.self="isFilterModalOpen = false"
      >
        <div
          class="w-full max-w-md overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xl"
        >
          <div
            class="flex items-center justify-between border-b border-stone-100 px-5 py-4"
          >
            <h2 class="text-sm font-bold text-stone-900">Filter Lanjutan</h2>
            <button
              type="button"
              class="rounded-lg p-1 text-stone-400 hover:bg-stone-100"
              @click="isFilterModalOpen = false"
            >
              <X class="h-4 w-4" />
            </button>
          </div>

          <form
            class="space-y-4 p-5 text-xs"
            @submit.prevent="applyAdvancedFilter"
          >
            <!-- Keyword Judul -->
            <div>
              <label class="block font-semibold text-stone-700"
                >Kata Kunci Judul</label
              >
              <input
                v-model="draftFilter.keyword"
                type="text"
                placeholder="Contoh: Konser, Summit, Run..."
                class="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2 text-stone-900 focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <!-- Lokasi -->
            <div>
              <label class="block font-semibold text-stone-700"
                >Lokasi / Kota</label
              >
              <input
                v-model="draftFilter.location"
                type="text"
                placeholder="Contoh: Jakarta, Bandung, Online..."
                class="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2 text-stone-900 focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <!-- Status Acara -->
            <div>
              <label class="block font-semibold text-stone-700"
                >Status Acara</label
              >
              <select
                v-model="draftFilter.status"
                class="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-stone-900 focus:border-emerald-700 focus:outline-none"
              >
                <option value="all">Semua Status</option>
                <option value="published">Tayang</option>
                <option value="draft">Draft</option>
                <option value="completed">Selesai</option>
                <option value="cancelled">Dibatalkan</option>
              </select>
            </div>

            <!-- Rentang Waktu -->
            <div>
              <label class="block font-semibold text-stone-700"
                >Rentang Tanggal Acara</label
              >
              <div class="mt-1.5 grid grid-cols-2 gap-2.5">
                <div>
                  <span class="block text-[10px] text-stone-400"
                    >Dari Tanggal</span
                  >
                  <input
                    v-model="draftFilter.dateFrom"
                    type="date"
                    class="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 text-stone-900 focus:border-emerald-700 focus:outline-none"
                  />
                </div>
                <div>
                  <span class="block text-[10px] text-stone-400"
                    >Sampai Tanggal</span
                  >
                  <input
                    v-model="draftFilter.dateTo"
                    type="date"
                    class="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 text-stone-900 focus:border-emerald-700 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div
              class="flex items-center justify-between border-t border-stone-100 pt-4"
            >
              <button
                type="button"
                class="font-semibold text-stone-500 hover:text-stone-800"
                @click="resetAllFilters"
              >
                Reset Filter
              </button>
              <div class="flex gap-2">
                <button
                  type="button"
                  class="rounded-xl border border-stone-200 px-4 py-2 font-semibold text-stone-600 hover:bg-stone-50"
                  @click="isFilterModalOpen = false"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  class="rounded-xl bg-emerald-800 px-4 py-2 font-semibold text-white hover:bg-emerald-900"
                >
                  Terapkan
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>
