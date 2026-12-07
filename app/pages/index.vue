<script setup lang="ts">
import {
  Search,
  ShieldCheck,
  Ticket,
  Clock,
  MapPin,
  ArrowRight,
  Sparkles,
  CalendarX2,
  Lock,
  UserPlus,
  LogIn,
  X,
  CheckCircle2,
  Wallet,
} from "@lucide/vue";
import { EVENT_CATEGORIES, type EventCategory } from "#shared/constants/event";

definePageMeta({
  middleware: async () => {
    try {
      const res = await $fetch<{
        user: { id: number; role: string } | null;
      }>("/api/auth/me", {
        headers: import.meta.server ? useRequestHeaders(["cookie"]) : undefined,
      });

      if (res?.user) {
        if (res.user.role === "ORGANIZER" || res.user.role === "ADMIN") {
          return navigateTo("/organizer/events");
        }
        return navigateTo("/explore");
      }
    } catch {
      // Jika belum login atau token invalid, biarkan tetap di Landing Page (/)
    }
  },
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

const { data: events, pending } = await useFetch<PublicEventItem[]>(
  "/api/events",
  {
    default: () => [],
  },
);

const searchQuery = ref("");
const selectedCategory = ref<"all" | EventCategory>("all");

// Modal Auth Gate saat user publik klik "Daftar / Beli Tiket"
const authModalEvent = ref<PublicEventItem | null>(null);

const openRegisterPrompt = (event: PublicEventItem) => {
  authModalEvent.value = event;
};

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
    year: "numeric",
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

const scrollToEvents = () => {
  document
    .getElementById("jelajah-event")
    ?.scrollIntoView({ behavior: "smooth" });
};
</script>

<template>
  <div>
    <!-- JUMBOTRON / HERO SECTION (Deep Emerald Theme) -->
    <section class="relative overflow-hidden bg-emerald-950 text-white">
      <!-- Subtle Decorative Grid & Glow -->
      <div
        class="pointer-events-none absolute inset-0 opacity-20"
        style="
          background-image: radial-gradient(#34d399 1px, transparent 1px);
          background-size: 28px 28px;
        "
      />
      <div
        class="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-emerald-700/30 blur-3xl"
      />

      <div
        class="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8"
      >
        <div class="mx-auto max-w-3xl text-center">
          <!-- Escrow Pill Badge -->
          <div
            class="inline-flex items-center gap-2 rounded-full border border-emerald-700/60 bg-emerald-900/70 px-3.5 py-1.5 text-xs font-medium text-emerald-200 backdrop-blur-sm"
          >
            <ShieldCheck class="h-4 w-4 text-emerald-400" />
            <span
              >100% Transaksi Tiket Dilindungi Rekening Bersama (Escrow)</span
            >
          </div>

          <h1
            class="mt-6 text-3xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-[1.15]"
          >
            Temukan Acara Seru, Beli Tiket Tanpa Rasa Was-Was.
          </h1>

          <p
            class="mt-5 text-base leading-relaxed text-emerald-100/80 sm:text-lg"
          >
            Jelajahi konser musik, seminar eksklusif, hingga komunitas hobi
            pilihan. Dana pembelian tiketmu aman ditahan sistem rekber Hivent
            hingga acara selesai terlaksana.
          </p>

          <!-- Search Box inside Jumbotron -->
          <div
            class="mx-auto mt-8 flex max-w-xl flex-col gap-2.5 rounded-2xl bg-white p-2 shadow-xl sm:flex-row sm:items-center"
          >
            <div class="relative flex-1">
              <Search
                class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
              />
              <input
                v-model="searchQuery"
                type="text"
                placeholder="Cari konser, workshop, turing, atau kota..."
                class="w-full rounded-xl bg-transparent py-2.5 pl-10 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none"
                @keyup.enter="scrollToEvents"
              />
            </div>
            <button
              type="button"
              class="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-800 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 transition-colors"
              @click="scrollToEvents"
            >
              Cari Acara
            </button>
          </div>

          <!-- Quick Auth / Explore Links -->
          <div
            class="mt-6 flex flex-wrap items-center justify-center gap-4 text-xs text-emerald-200/90"
          >
            <span>Belum punya akun peserta?</span>
            <NuxtLink
              to="/register"
              class="inline-flex items-center gap-1 font-semibold text-white underline decoration-emerald-400 underline-offset-4 hover:text-emerald-200"
            >
              Daftar Gratis Sekarang
              <ArrowRight class="h-3.5 w-3.5" />
            </NuxtLink>
          </div>
        </div>
      </div>
    </section>

    <!-- EVENT DISCOVERY SECTION -->
    <section
      id="jelajah-event"
      class="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
    >
      <!-- Section Heading & Category Filter -->
      <div
        class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"
      >
        <div>
          <span
            class="text-xs font-bold uppercase tracking-wider text-emerald-800"
            >Katalog Acara</span
          >
          <h2 class="mt-1 text-2xl font-bold tracking-tight text-stone-900">
            Acara Pilihan yang Sedang Tayang
          </h2>
          <p class="mt-1 text-sm text-stone-500">
            Lihat detail jadwal dan kategori tiket. Masuk atau daftar akun untuk
            mengamankan slotmu.
          </p>
        </div>

        <div class="text-xs font-medium text-stone-500">
          Menampilkan
          <strong class="text-stone-900">{{ filteredEvents.length }}</strong>
          acara tersedia
        </div>
      </div>

      <!-- Category Pills -->
      <div class="mt-6 flex items-center gap-2 overflow-x-auto pb-2">
        <button
          type="button"
          :class="[
            'rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors',
            selectedCategory === 'all'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'border border-stone-200 bg-white text-stone-600 hover:bg-stone-100',
          ]"
          @click="selectedCategory = 'all'"
        >
          Semua Kategori
        </button>

        <button
          v-for="cat in EVENT_CATEGORIES"
          :key="cat.value"
          type="button"
          :class="[
            'rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors',
            selectedCategory === cat.value
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'border border-stone-200 bg-white text-stone-600 hover:bg-stone-100',
          ]"
          @click="selectedCategory = cat.value"
        >
          {{ cat.label }}
        </button>
      </div>

      <!-- Loading Skeleton -->
      <div
        v-if="pending"
        class="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
      >
        <div
          v-for="n in 3"
          :key="n"
          class="overflow-hidden rounded-2xl border border-stone-200/80 bg-white"
        >
          <div class="aspect-video w-full animate-pulse bg-stone-200/70" />
          <div class="space-y-3 p-5">
            <div class="h-5 w-3/4 animate-pulse rounded bg-stone-200/70" />
            <div class="h-4 w-1/2 animate-pulse rounded bg-stone-100" />
            <div class="h-10 w-full animate-pulse rounded-xl bg-stone-100" />
          </div>
        </div>
      </div>

      <!-- Empty State -->
      <div
        v-else-if="filteredEvents.length === 0"
        class="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-16 text-center"
      >
        <div
          class="flex h-12 w-12 items-center justify-center rounded-full bg-stone-100 text-stone-500"
        >
          <CalendarX2 class="h-6 w-6" />
        </div>
        <h3 class="mt-4 text-base font-semibold text-stone-900">
          Belum ada acara yang cocok
        </h3>
        <p class="mt-1 max-w-sm text-sm text-stone-500">
          Coba pilih kategori lain atau reset kata kunci pencarianmu untuk
          melihat acara yang sedang tayang.
        </p>
        <button
          v-if="selectedCategory !== 'all' || searchQuery"
          type="button"
          class="mt-5 rounded-xl border border-stone-200 bg-stone-50 px-4 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100"
          @click="
            selectedCategory = 'all';
            searchQuery = '';
          "
        >
          Reset Pencarian
        </button>
      </div>

      <!-- Public Events Grid -->
      <div
        v-else
        class="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
      >
        <article
          v-for="event in filteredEvents"
          :key="event.id"
          class="group flex flex-col overflow-hidden rounded-2xl border border-stone-200/90 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-800/30 hover:shadow-md"
        >
          <!-- Event Banner -->
          <NuxtLink
            :to="`/events/${event.slug}`"
            class="relative aspect-video w-full overflow-hidden bg-stone-100"
          >
            <img
              v-if="event.bannerUrl"
              :src="event.bannerUrl"
              :alt="event.title"
              class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <div
              v-else
              class="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-emerald-950 to-emerald-800 text-emerald-100/80"
            >
              <Ticket class="h-7 w-7" :stroke-width="1.6" />
              <span class="text-xs font-semibold tracking-wide"
                >HIVENT OFFICIAL EVENT</span
              >
            </div>

            <!-- Category Badge -->
            <span
              class="absolute left-3 top-3 rounded-lg bg-stone-900/80 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm"
            >
              {{ getCategoryLabel(event.category) }}
            </span>

            <!-- Quota Pill -->
            <span
              class="absolute bottom-3 right-3 rounded-md bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-stone-800 backdrop-blur-sm"
            >
              {{ event.totalQuota }} Kuota
            </span>
          </NuxtLink>

          <!-- Card Content -->
          <div class="flex flex-1 flex-col p-5">
            <p
              v-if="event.organizerName"
              class="text-[11px] font-semibold text-emerald-800"
            >
              Oleh {{ event.organizerName }}
            </p>

            <h3
              class="mt-1 line-clamp-2 text-base font-bold leading-snug text-stone-900 group-hover:text-emerald-800 transition-colors"
            >
              <NuxtLink :to="`/events/${event.slug}`">
                {{ event.title }}
              </NuxtLink>
            </h3>

            <!-- Date & Venue -->
            <div class="mt-3 space-y-1.5 text-xs text-stone-500">
              <div class="flex items-center gap-2">
                <Clock class="h-4 w-4 shrink-0 text-stone-400" />
                <span>{{ formatDate(event.startDatetime) }} WIB</span>
              </div>

              <div class="flex items-center gap-2">
                <MapPin class="h-4 w-4 shrink-0 text-stone-400" />
                <span class="truncate">
                  {{
                    event.locationType === "online"
                      ? event.venueName || "Online Event"
                      : event.venueName
                        ? `${event.venueName}${event.city ? `, ${event.city}` : ""}`
                        : "Lokasi segera diumumkan"
                  }}
                </span>
              </div>
            </div>

            <!-- Price & Action Buttons -->
            <div class="mt-5 border-t border-stone-100 pt-4">
              <div class="flex items-baseline justify-between">
                <span class="text-[11px] text-stone-400">Mulai dari</span>
                <span class="text-base font-extrabold text-emerald-800">
                  {{ formatRupiah(event.startingPrice) }}
                </span>
              </div>

              <div class="mt-4 grid grid-cols-2 gap-2">
                <NuxtLink
                  :to="`/events/${event.slug}`"
                  class="rounded-xl border border-stone-200 bg-stone-50 py-2.5 text-center text-xs font-semibold text-stone-800 hover:bg-stone-100 transition-colors"
                >
                  Lihat Detail
                </NuxtLink>

                <button
                  type="button"
                  class="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-800 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900 transition-colors"
                  @click="openRegisterPrompt(event)"
                >
                  <Ticket class="h-3.5 w-3.5" />
                  Daftar Event
                </button>
              </div>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- HOW ESCROW WORKS SECTION -->
    <section
      id="cara-kerja"
      class="border-t border-stone-200/80 bg-white py-14"
    >
      <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div class="mx-auto max-w-2xl text-center">
          <span
            class="text-xs font-bold uppercase tracking-wider text-emerald-800"
            >Kenapa Hivent?</span
          >
          <h2 class="mt-1 text-2xl font-bold tracking-tight text-stone-900">
            Belanja Tiket Aman dengan Sistem Rekber
          </h2>
        </div>

        <div class="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div
            class="rounded-2xl border border-stone-200/80 bg-stone-50/70 p-6"
          >
            <div
              class="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-800/10 text-emerald-800"
            >
              <Wallet class="h-5 w-5" />
            </div>
            <h3 class="mt-4 text-base font-bold text-stone-900">
              1. Dana Ditahan Aman
            </h3>
            <p class="mt-1.5 text-xs leading-relaxed text-stone-600">
              Pembayaran tiket tidak langsung masuk ke kantong penyelenggara,
              melainkan disimpan aman di rekening bersama Hivent.
            </p>
          </div>

          <div
            class="rounded-2xl border border-stone-200/80 bg-stone-50/70 p-6"
          >
            <div
              class="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-800/10 text-emerald-800"
            >
              <Ticket class="h-5 w-5" />
            </div>
            <h3 class="mt-4 text-base font-bold text-stone-900">
              2. E-Ticket Instan & Terverifikasi
            </h3>
            <p class="mt-1.5 text-xs leading-relaxed text-stone-600">
              Setelah pembayaran terkonfirmasi otomatis, e-ticket resmi langsung
              terbit di akunmu dan siap dipindai saat hari-H.
            </p>
          </div>

          <div
            class="rounded-2xl border border-stone-200/80 bg-stone-50/70 p-6"
          >
            <div
              class="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-800/10 text-emerald-800"
            >
              <CheckCircle2 class="h-5 w-5" />
            </div>
            <h3 class="mt-4 text-base font-bold text-stone-900">
              3. Garansi Acara Terlaksana
            </h3>
            <p class="mt-1.5 text-xs leading-relaxed text-stone-600">
              Dana baru dicairkan ke Event Organizer setelah acara selesai. Jika
              acara dibatalkan penyelenggara, dana dikembalikan.
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- AUTH GATE MODAL (Muncul saat klik "Daftar Event" di halaman publik) -->
    <Teleport to="body">
      <div
        v-if="authModalEvent"
        class="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-xs"
        @click.self="authModalEvent = null"
      >
        <div
          class="w-full max-w-md overflow-hidden rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl"
        >
          <div class="flex items-start justify-between gap-4">
            <div
              class="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800"
            >
              <Lock class="h-5 w-5" />
            </div>
            <button
              type="button"
              class="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
              @click="authModalEvent = null"
            >
              <X class="h-5 w-5" />
            </button>
          </div>

          <h3 class="mt-4 text-lg font-bold text-stone-900">
            Masuk atau Daftar untuk Membeli Tiket
          </h3>
          <p class="mt-1.5 text-xs leading-relaxed text-stone-600">
            Untuk mendaftar ke acara
            <strong class="text-stone-900">{{ authModalEvent.title }}</strong
            >, silakan masuk ke akun Hivent kamu atau buat akun baru terlebih
            dahulu agar e-ticket tersimpan aman.
          </p>

          <div class="mt-6 flex flex-col gap-2.5">
            <NuxtLink
              :to="`/register?redirect=/events/${authModalEvent.slug}`"
              class="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 py-3 text-xs font-semibold text-white hover:bg-emerald-900 transition-colors"
            >
              <UserPlus class="h-4 w-4" />
              Daftar Akun Baru
            </NuxtLink>

            <NuxtLink
              :to="`/login?redirect=/events/${authModalEvent.slug}`"
              class="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white py-3 text-xs font-semibold text-stone-800 hover:bg-stone-50 transition-colors"
            >
              <LogIn class="h-4 w-4 text-stone-500" />
              Sudah Punya Akun? Masuk
            </NuxtLink>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
