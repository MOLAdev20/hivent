<script setup lang="ts">
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Globe,
  ExternalLink,
  Ticket,
  ShieldCheck,
  Share2,
  Check,
  Plus,
  Minus,
  Lock,
  UserPlus,
  LogIn,
  X,
  Building2,
} from "@lucide/vue";
import { EVENT_CATEGORIES, type EventCategory } from "#shared/constants/event";

interface PublicTicketItem {
  id: number;
  name: string;
  price: string;
  quota: number;
  maxPurchase: number;
  sold: number;
}

interface PublicEventDetail {
  id: number;
  title: string;
  slug: string;
  bannerUrl: string | null;
  category: EventCategory;
  description: string;
  contactInfo: string;
  startDatetime: string;
  endDatetime: string;
  locationType: "offline" | "online";
  venueName: string | null;
  address: string | null;
  city: string | null;
  mapsUrl: string | null;
  status: string;
  organizerName: string | null;
  tickets: PublicTicketItem[];
}

const route = useRoute();
const slug = route.params.slug as string;

const { data: eventData, error } = await useFetch<PublicEventDetail>(
  `/api/events/${slug}`,
);

// State kuantitas tiket yang dipilih user: { [ticketId]: quantity }
const selectedQuantities = reactive<Record<number, number>>({});

const getQty = (ticketId: number) => selectedQuantities[ticketId] ?? 0;

const incrementQty = (ticket: PublicTicketItem) => {
  const current = getQty(ticket.id);
  const available = ticket.quota - ticket.sold;
  const maxAllowed = Math.min(ticket.maxPurchase, available);
  if (current < maxAllowed) {
    selectedQuantities[ticket.id] = current + 1;
  }
};

const decrementQty = (ticketId: number) => {
  const current = getQty(ticketId);
  if (current > 0) {
    selectedQuantities[ticketId] = current - 1;
  }
};

const totalSelectedTickets = computed(() => {
  return Object.values(selectedQuantities).reduce((sum, q) => sum + q, 0);
});

const totalAmount = computed(() => {
  if (!eventData.value) return 0;
  return eventData.value.tickets.reduce((sum, t) => {
    const qty = getQty(t.id);
    return sum + qty * Number(t.price || 0);
  }, 0);
});

// Auth Gate Modal saat klik "Lanjut Pemesanan"
const showAuthModal = ref(false);

const handleProceedCheckout = () => {
  if (totalSelectedTickets.value === 0) return;
  // Arahkan ke modal login/register terlebih dahulu sebelum checkout Midtrans
  showAuthModal.value = true;
};

// Share / Copy URL
const isCopied = ref(false);
const shareEvent = async () => {
  await navigator.clipboard.writeText(window.location.href);
  isCopied.value = true;
  setTimeout(() => (isCopied.value = false), 2000);
};

const categoryLabel = computed(() => {
  if (!eventData.value) return "";
  return (
    EVENT_CATEGORIES.find((c) => c.value === eventData.value?.category)
      ?.label ?? eventData.value.category
  );
});

const formatDate = (iso: string) => {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
};

const formatTime = (iso: string) => {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
};

const formatRupiah = (amount: number | string) => {
  const num = Number(amount || 0);
  if (num <= 0) return "Gratis";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
};
</script>

<template>
  <!-- 404 Not Found State -->
  <div v-if="error" class="mx-auto max-w-3xl px-4 py-20 text-center">
    <div class="rounded-2xl border border-stone-200 bg-white p-10">
      <h1 class="text-xl font-bold text-stone-900">Acara Tidak Ditemukan</h1>
      <p class="mt-2 text-sm text-stone-500">
        Tautan acara mungkin sudah berakhir, dibatalkan, atau belum
        dipublikasikan oleh penyelenggara.
      </p>
      <NuxtLink
        to="/"
        class="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900 transition-colors"
      >
        <ArrowLeft class="h-4 w-4" />
        Jelajahi Acara Lainnya
      </NuxtLink>
    </div>
  </div>

  <!-- Main Event Detail -->
  <div
    v-else-if="eventData"
    class="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 pb-20"
  >
    <!-- Top Breadcrumb & Share -->
    <div class="mb-5 flex items-center justify-between gap-4">
      <NuxtLink
        to="/#jelajah-event"
        class="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-emerald-800 transition-colors"
      >
        <ArrowLeft class="h-4 w-4" />
        Kembali ke Katalog Acara
      </NuxtLink>

      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-colors"
        @click="shareEvent"
      >
        <Check v-if="isCopied" class="h-3.5 w-3.5 text-emerald-700" />
        <Share2 v-else class="h-3.5 w-3.5 text-stone-400" />
        {{ isCopied ? "Tautan Disalin" : "Bagikan Acara" }}
      </button>
    </div>

    <!-- Hero Banner -->
    <div
      class="overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-xs"
    >
      <div class="relative aspect-video max-h-[420px] w-full bg-emerald-950">
        <img
          v-if="eventData.bannerUrl"
          :src="eventData.bannerUrl"
          :alt="eventData.title"
          class="h-full w-full object-cover"
        />
        <div
          v-else
          class="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-emerald-950 via-emerald-900 to-stone-900 text-emerald-100/80"
        >
          <Ticket class="h-10 w-10" :stroke-width="1.5" />
          <span class="text-xs font-bold uppercase tracking-widest"
            >Hivent Official Event</span
          >
        </div>
      </div>

      <!-- Event Title & Quick Meta Bar -->
      <div class="p-6 sm:p-8">
        <div class="flex flex-wrap items-center gap-2.5">
          <span
            class="rounded-lg bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 ring-1 ring-emerald-700/15"
          >
            {{ categoryLabel }}
          </span>
          <span
            class="inline-flex items-center gap-1.5 rounded-lg bg-stone-100 px-3 py-1 text-xs font-medium text-stone-700"
          >
            <ShieldCheck class="h-3.5 w-3.5 text-emerald-700" />
            Terlindungi Rekber Hivent
          </span>
        </div>

        <h1
          class="mt-4 text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl"
        >
          {{ eventData.title }}
        </h1>

        <div
          class="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-stone-600"
        >
          <div v-if="eventData.organizerName" class="flex items-center gap-2">
            <Building2 class="h-4 w-4 text-emerald-800" />
            <span
              >Diselenggarakan oleh
              <strong class="text-stone-900">{{
                eventData.organizerName
              }}</strong></span
            >
          </div>
          <div class="flex items-center gap-2">
            <Calendar class="h-4 w-4 text-emerald-800" />
            <span>{{ formatDate(eventData.startDatetime) }}</span>
          </div>
          <div class="flex items-center gap-2">
            <MapPin class="h-4 w-4 text-emerald-800" />
            <span>
              {{
                eventData.locationType === "online"
                  ? "Online Event"
                  : `${eventData.venueName || ""}${eventData.city ? `, ${eventData.city}` : ""}`
              }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Main 2-Column Content -->
    <div class="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
      <!-- LEFT COLUMN (8 Cols): Description & Ticket Selection -->
      <div class="space-y-8 lg:col-span-8">
        <!-- Rich Text Description -->
        <section
          class="rounded-2xl border border-stone-200/90 bg-white p-6 sm:p-8"
        >
          <h2
            class="border-b border-stone-100 pb-4 text-lg font-bold text-stone-900"
          >
            Deskripsi & Syarat Ketentuan
          </h2>
          <div
            class="hivent-rich-content mt-5 text-sm leading-relaxed text-stone-700"
            v-html="eventData.description"
          />
        </section>

        <!-- Ticket Selection Section -->
        <section id="pilih-tiket" class="space-y-4">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <Ticket class="h-5 w-5 text-emerald-800" />
              <h2 class="text-lg font-bold text-stone-900">
                Pilih Kategori Tiket
              </h2>
            </div>
            <span class="text-xs text-stone-500"
              >Pilih jumlah tiket yang ingin dipesan</span
            >
          </div>

          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div
              v-for="ticket in eventData.tickets"
              :key="ticket.id"
              :class="[
                'flex flex-col overflow-hidden rounded-2xl border bg-white transition-all',
                getQty(ticket.id) > 0
                  ? 'border-emerald-800 ring-2 ring-emerald-800/15'
                  : 'border-stone-200/90',
              ]"
            >
              <!-- Ticket Body -->
              <div class="flex-1 p-5">
                <div class="flex items-center justify-between text-[11px]">
                  <span
                    class="rounded bg-emerald-50 px-2 py-0.5 font-bold uppercase tracking-wider text-emerald-800"
                  >
                    E-Ticket
                  </span>
                  <span class="text-stone-400">
                    Sisa {{ Math.max(0, ticket.quota - ticket.sold) }} tiket
                  </span>
                </div>

                <h3 class="mt-3 text-base font-bold text-stone-900">
                  {{ ticket.name }}
                </h3>

                <p class="mt-2 text-xl font-extrabold text-emerald-800">
                  {{ formatRupiah(ticket.price) }}
                </p>

                <p class="mt-1 text-[11px] text-stone-500">
                  Maksimal {{ ticket.maxPurchase }} tiket per transaksi
                </p>
              </div>

              <!-- Perforated Stub Divider -->
              <div class="relative flex items-center">
                <div
                  class="h-5 w-5 -ml-2.5 shrink-0 rounded-full border border-stone-200/90 bg-stone-50"
                />
                <div class="w-full border-t-2 border-dashed border-stone-200" />
                <div
                  class="h-5 w-5 -mr-2.5 shrink-0 rounded-full border border-stone-200/90 bg-stone-50"
                />
              </div>

              <!-- Quantity Selector Footer -->
              <div
                class="flex items-center justify-between bg-stone-50/70 px-5 py-3.5"
              >
                <span class="text-xs font-semibold text-stone-600"
                  >Jumlah Tiket</span
                >

                <div class="flex items-center gap-3">
                  <button
                    type="button"
                    :disabled="getQty(ticket.id) === 0"
                    class="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 disabled:opacity-40 transition-colors"
                    @click="decrementQty(ticket.id)"
                  >
                    <Minus class="h-3.5 w-3.5" />
                  </button>

                  <span
                    class="w-5 text-center text-sm font-bold text-stone-900"
                  >
                    {{ getQty(ticket.id) }}
                  </span>

                  <button
                    type="button"
                    :disabled="
                      getQty(ticket.id) >=
                      Math.min(ticket.maxPurchase, ticket.quota - ticket.sold)
                    "
                    class="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-800 text-white hover:bg-emerald-900 disabled:opacity-40 transition-colors"
                    @click="incrementQty(ticket)"
                  >
                    <Plus class="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <!-- RIGHT COLUMN (4 Cols): Sticky Venue & Checkout Summary -->
      <aside class="space-y-5 lg:sticky lg:top-24 lg:col-span-4">
        <!-- Checkout Summary Card -->
        <div
          class="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-xs"
        >
          <h3 class="text-base font-bold text-stone-900">Ringkasan Pesanan</h3>

          <div
            v-if="totalSelectedTickets === 0"
            class="mt-4 rounded-xl bg-stone-50 p-4 text-center text-xs text-stone-500"
          >
            Pilih minimal 1 tiket di sebelah kiri untuk melanjutkan pendaftaran.
          </div>

          <div
            v-else
            class="mt-4 space-y-2.5 border-b border-stone-100 pb-4 text-xs"
          >
            <template v-for="t in eventData.tickets" :key="t.id">
              <div
                v-if="getQty(t.id) > 0"
                class="flex items-center justify-between gap-2"
              >
                <span class="text-stone-600">
                  {{ t.name }}
                  <strong class="text-stone-900">×{{ getQty(t.id) }}</strong>
                </span>
                <span class="font-semibold text-stone-900">
                  {{ formatRupiah(Number(t.price) * getQty(t.id)) }}
                </span>
              </div>
            </template>
          </div>

          <div class="mt-4 flex items-center justify-between">
            <span class="text-xs font-medium text-stone-500"
              >Total Pembayaran</span
            >
            <span class="text-lg font-extrabold text-emerald-800">
              {{ formatRupiah(totalAmount) }}
            </span>
          </div>

          <button
            type="button"
            :disabled="totalSelectedTickets === 0"
            class="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 py-3 text-xs font-semibold text-white shadow-sm hover:bg-emerald-900 disabled:cursor-not-allowed disabled:bg-stone-300 transition-colors"
            @click="handleProceedCheckout"
          >
            <Ticket class="h-4 w-4" />
            {{
              totalSelectedTickets > 0
                ? `Pesan ${totalSelectedTickets} Tiket Sekarang`
                : "Pilih Tiket Terlebih Dahulu"
            }}
          </button>

          <p
            class="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-stone-500"
          >
            <ShieldCheck class="h-3.5 w-3.5 text-emerald-700" />
            Dana aman ditahan rekber hingga acara selesai
          </p>
        </div>

        <!-- Schedule & Location Card -->
        <div
          class="rounded-2xl border border-stone-200/90 bg-white p-6 space-y-4"
        >
          <h3 class="text-sm font-bold text-stone-900">
            Jadwal & Lokasi Acara
          </h3>

          <div class="space-y-3.5 text-xs">
            <div class="flex items-start gap-3">
              <Calendar class="mt-0.5 h-4 w-4 shrink-0 text-emerald-800" />
              <div>
                <p class="font-semibold text-stone-900">
                  {{ formatDate(eventData.startDatetime) }}
                </p>
                <p class="mt-0.5 text-stone-500">
                  Pukul {{ formatTime(eventData.startDatetime) }} –
                  {{ formatTime(eventData.endDatetime) }} WIB
                </p>
              </div>
            </div>

            <div
              class="border-t border-stone-100 pt-3.5 flex items-start gap-3"
            >
              <Globe
                v-if="eventData.locationType === 'online'"
                class="mt-0.5 h-4 w-4 shrink-0 text-emerald-800"
              />
              <MapPin v-else class="mt-0.5 h-4 w-4 shrink-0 text-emerald-800" />
              <div>
                <p class="font-semibold text-stone-900">
                  {{
                    eventData.locationType === "online"
                      ? "Online Event"
                      : eventData.venueName || "Lokasi Offline"
                  }}
                </p>
                <p v-if="eventData.city" class="text-stone-600">
                  {{ eventData.city }}
                </p>
                <p
                  v-if="eventData.address"
                  class="mt-1 leading-relaxed text-stone-500"
                >
                  {{ eventData.address }}
                </p>
                <a
                  v-if="eventData.mapsUrl"
                  :href="eventData.mapsUrl"
                  target="_blank"
                  class="mt-2 inline-flex items-center gap-1 font-semibold text-emerald-800 hover:underline"
                >
                  Lihat Peta Lokasi
                  <ExternalLink class="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>

    <!-- AUTH GATE MODAL -->
    <Teleport to="body">
      <div
        v-if="showAuthModal"
        class="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-xs"
        @click.self="showAuthModal = false"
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
              @click="showAuthModal = false"
            >
              <X class="h-5 w-5" />
            </button>
          </div>

          <h3 class="mt-4 text-lg font-bold text-stone-900">
            Login atau Daftar untuk Checkout
          </h3>
          <p class="mt-1.5 text-xs leading-relaxed text-stone-600">
            Kamu memilih
            <strong class="text-stone-900"
              >{{ totalSelectedTickets }} tiket</strong
            >
            dengan total
            <strong class="text-emerald-800">{{
              formatRupiah(totalAmount)
            }}</strong
            >. Masuk atau daftar akun peserta untuk melanjutkan pembayaran dan
            penerbitan e-ticket.
          </p>

          <div class="mt-6 flex flex-col gap-2.5">
            <NuxtLink
              :to="`/register?redirect=/events/${eventData.slug}`"
              class="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 py-3 text-xs font-semibold text-white hover:bg-emerald-900 transition-colors"
            >
              <UserPlus class="h-4 w-4" />
              Daftar Akun Baru
            </NuxtLink>

            <NuxtLink
              :to="`/login?redirect=/events/${eventData.slug}`"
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

<style scoped>
.hivent-rich-content :deep(h2) {
  font-size: 1.125rem;
  font-weight: 700;
  color: #1c1917;
  margin-top: 1.25rem;
  margin-bottom: 0.5rem;
}
.hivent-rich-content :deep(h3) {
  font-size: 1rem;
  font-weight: 700;
  color: #1c1917;
  margin-top: 1rem;
  margin-bottom: 0.375rem;
}
.hivent-rich-content :deep(p) {
  margin-bottom: 0.75rem;
}
.hivent-rich-content :deep(ul) {
  list-style-type: disc;
  padding-left: 1.25rem;
  margin-bottom: 0.75rem;
}
.hivent-rich-content :deep(ol) {
  list-style-type: decimal;
  padding-left: 1.25rem;
  margin-bottom: 0.75rem;
}
.hivent-rich-content :deep(li) {
  margin-bottom: 0.25rem;
}
</style>
