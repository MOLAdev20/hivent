<script setup lang="ts">
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Globe,
  Phone,
  Ticket,
  SquarePen,
  ExternalLink,
  Copy,
  Check,
  ImagePlus,
  Upload,
  Loader2,
  Wallet,
  Users,
  Eye,
  EyeOff,
  Ban,
  MoreVertical,
} from "@lucide/vue";
import { EVENT_CATEGORIES, type EventCategory } from "#shared/constants/event";

definePageMeta({
  layout: "organizer",
  middleware: "organizer",
});

type EventStatus = "draft" | "published" | "completed" | "cancelled";

interface TicketItem {
  id: number;
  name: string;
  price: string;
  quota: number;
  maxPurchase: number;
  sold: number;
}

interface EventDetailResponse {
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
  status: EventStatus;
  tickets: TicketItem[];
  summary: {
    ticketsSold: number;
    totalQuota: number;
    grossRevenue: number;
  };
}

const route = useRoute();
const eventId = route.params.id;

const {
  data: eventData,
  refresh,
  error,
} = await useFetch<EventDetailResponse>(`/api/organizer/events/${eventId}`);

// Floating Option Menu State
const isMenuOpen = ref(false);
const menuRef = ref<HTMLElement | null>(null);

const handleClickOutside = (e: MouseEvent) => {
  if (menuRef.value && !menuRef.value.contains(e.target as Node)) {
    isMenuOpen.value = false;
  }
};

onMounted(() => document.addEventListener("click", handleClickOutside));
onUnmounted(() => document.removeEventListener("click", handleClickOutside));

// State Banner Once Upload & Preview (Supabase)
const fileInput = ref<HTMLInputElement | null>(null);
const selectedFile = ref<File | null>(null);
const previewUrl = ref<string | null>(null);
const isUploadingBanner = ref(false);
const bannerError = ref("");

const handleFileSelect = (e: Event) => {
  bannerError.value = "";
  const target = e.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    bannerError.value = "Format file harus berupa gambar (JPG, PNG, WebP).";
    return;
  }
  if (file.size > 3 * 1024 * 1024) {
    bannerError.value = "Ukuran gambar maksimal 3MB.";
    return;
  }

  selectedFile.value = file;
  previewUrl.value = URL.createObjectURL(file);
};

const cancelPreview = () => {
  selectedFile.value = null;
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value);
    previewUrl.value = null;
  }
  if (fileInput.value) fileInput.value.value = "";
};

const uploadBanner = async () => {
  if (!selectedFile.value) return;
  isUploadingBanner.value = true;
  bannerError.value = "";

  try {
    const formData = new FormData();
    formData.append("banner", selectedFile.value);

    await $fetch(`/api/organizer/events/${eventId}/banner`, {
      method: "POST",
      body: formData,
    });

    cancelPreview();
    await refresh();
  } catch (err: any) {
    bannerError.value = err?.data?.statusMessage || "Gagal mengunggah banner.";
  } finally {
    isUploadingBanner.value = false;
  }
};

// State Ubah Status
const isUpdatingStatus = ref(false);
const changeStatus = async (newStatus: "draft" | "published" | "cancelled") => {
  if (!eventData.value || isUpdatingStatus.value) return;
  isMenuOpen.value = false;
  isUpdatingStatus.value = true;
  try {
    await $fetch(`/api/organizer/events/${eventId}/status`, {
      method: "PATCH",
      body: { status: newStatus },
    });
    await refresh();
  } finally {
    isUpdatingStatus.value = false;
  }
};

// Copy Public URL
const isCopied = ref(false);
const copyPublicLink = async () => {
  if (!eventData.value) return;
  const url = `${window.location.origin}/events/${eventData.value.slug}`;
  await navigator.clipboard.writeText(url);
  isCopied.value = true;
  setTimeout(() => {
    isCopied.value = false;
    isMenuOpen.value = false;
  }, 1200);
};

const categoryLabel = computed(() => {
  if (!eventData.value) return "";
  return (
    EVENT_CATEGORIES.find((c) => c.value === eventData.value?.category)
      ?.label ?? eventData.value.category
  );
});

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

const formatDateTime = (iso: string) => {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
};

const formatRupiah = (amount: number | string) => {
  const num = Number(amount || 0);
  if (num === 0) return "Gratis";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
};
</script>

<template>
  <div
    v-if="error"
    class="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center"
  >
    <p class="text-sm font-semibold text-rose-800">
      Acara tidak ditemukan atau kamu tidak memiliki akses.
    </p>
    <NuxtLink
      to="/organizer/events"
      class="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:underline"
    >
      <ArrowLeft class="h-4 w-4" />
      Kembali ke Daftar Acara
    </NuxtLink>
  </div>

  <div v-else-if="eventData" class="space-y-6 pb-16">
    <!-- Top Navigation & Title + Floating Option Menu -->
    <div class="flex items-start justify-between gap-4">
      <div class="space-y-2">
        <NuxtLink
          to="/organizer/events"
          class="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-stone-900 transition-colors"
        >
          <ArrowLeft class="h-4 w-4" />
          Kembali ke Acara Saya
        </NuxtLink>

        <div class="flex flex-wrap items-center gap-2.5">
          <h1 class="text-2xl font-bold tracking-tight text-stone-900">
            {{ eventData.title }}
          </h1>
          <span
            :class="[
              'inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold ring-1',
              statusConfig[eventData.status].classes,
            ]"
          >
            {{ statusConfig[eventData.status].label }}
          </span>
          <span
            class="rounded-lg bg-stone-200/70 px-2.5 py-1 text-xs font-medium text-stone-700"
          >
            {{ categoryLabel }}
          </span>
        </div>
      </div>

      <!-- Three Dots Option Button & Floating Menu -->
      <div ref="menuRef" class="relative shrink-0 pt-5">
        <button
          type="button"
          class="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700 shadow-xs hover:bg-stone-50 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 transition-colors"
          aria-label="Opsi acara"
          @click.stop="isMenuOpen = !isMenuOpen"
        >
          <MoreVertical class="h-5 w-5" />
        </button>

        <Transition
          enter-active-class="transition duration-150 ease-out"
          enter-from-class="opacity-0 scale-95 -translate-y-1"
          enter-to-class="opacity-100 scale-100 translate-y-0"
          leave-active-class="transition duration-100 ease-in"
          leave-from-class="opacity-100 scale-100 translate-y-0"
          leave-to-class="opacity-0 scale-95 -translate-y-1"
        >
          <div
            v-if="isMenuOpen"
            class="absolute right-0 z-30 mt-2 w-56 origin-top-right divide-y divide-stone-100 rounded-2xl border border-stone-200 bg-white p-1.5 shadow-lg ring-1 ring-stone-900/5"
          >
            <div class="py-1">
              <!-- Publikasikan / Draft -->
              <button
                v-if="eventData.status === 'draft'"
                type="button"
                :disabled="isUpdatingStatus"
                class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-emerald-800 hover:bg-emerald-50 transition-colors"
                @click="changeStatus('published')"
              >
                <Eye class="h-4 w-4" />
                Publikasikan Acara
              </button>

              <button
                v-else-if="eventData.status === 'published'"
                type="button"
                :disabled="isUpdatingStatus"
                class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-amber-800 hover:bg-amber-50 transition-colors"
                @click="changeStatus('draft')"
              >
                <EyeOff class="h-4 w-4" />
                Tarik ke Draft
              </button>

              <!-- Edit Info -->
              <NuxtLink
                :to="`/organizer/events/${eventData.id}/edit`"
                class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100 transition-colors"
              >
                <SquarePen class="h-4 w-4 text-stone-400" />
                Edit Detail Acara
              </NuxtLink>
            </div>

            <div class="py-1">
              <!-- Salin Link -->
              <button
                type="button"
                class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-stone-700 hover:bg-stone-100 transition-colors"
                @click="copyPublicLink"
              >
                <Check v-if="isCopied" class="h-4 w-4 text-emerald-700" />
                <Copy v-else class="h-4 w-4 text-stone-400" />
                {{
                  isCopied ? "Tautan Berhasil Disalin" : "Salin Tautan Acara"
                }}
              </button>

              <!-- Preview Halaman Publik -->
              <NuxtLink
                :to="`/events/${eventData.slug}`"
                target="_blank"
                class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100 transition-colors"
              >
                <ExternalLink class="h-4 w-4 text-stone-400" />
                Lihat Halaman Publik
              </NuxtLink>
            </div>

            <!-- Danger Action -->
            <div
              v-if="
                eventData.status !== 'cancelled' &&
                eventData.status !== 'completed'
              "
              class="py-1"
            >
              <button
                type="button"
                :disabled="isUpdatingStatus"
                class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                @click="changeStatus('cancelled')"
              >
                <Ban class="h-4 w-4" />
                Batalkan Acara
              </button>
            </div>
          </div>
        </Transition>
      </div>
    </div>

    <!-- TOP BANNER HERO (Wide, Compact Height, Once Upload & Preview) -->
    <section
      class="overflow-hidden rounded-2xl border border-stone-200/90 bg-white"
    >
      <input
        ref="fileInput"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        class="hidden"
        @change="handleFileSelect"
      />

      <div class="relative h-48 w-full bg-stone-100 sm:h-60">
        <template v-if="previewUrl || eventData.bannerUrl">
          <img
            :src="previewUrl || eventData.bannerUrl!"
            alt="Banner Acara"
            class="h-full w-full object-cover"
          />

          <!-- Overlay Controls -->
          <div
            class="absolute inset-0 bg-gradient-to-t from-stone-950/55 via-transparent to-transparent"
          />

          <span
            v-if="previewUrl"
            class="absolute left-4 top-4 rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-bold text-white shadow-sm"
          >
            Preview Banner Baru
          </span>

          <div class="absolute bottom-4 right-4 flex items-center gap-2">
            <template v-if="previewUrl">
              <button
                type="button"
                :disabled="isUploadingBanner"
                class="rounded-xl bg-white/90 px-3.5 py-2 text-xs font-semibold text-stone-800 backdrop-blur-sm hover:bg-white transition-colors"
                @click="cancelPreview"
              >
                Batal
              </button>
              <button
                type="button"
                :disabled="isUploadingBanner"
                class="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-900 disabled:opacity-60 transition-colors"
                @click="uploadBanner"
              >
                <Loader2
                  v-if="isUploadingBanner"
                  class="h-3.5 w-3.5 animate-spin"
                />
                <Upload v-else class="h-3.5 w-3.5" />
                {{ isUploadingBanner ? "Mengunggah..." : "Simpan Banner" }}
              </button>
            </template>

            <button
              v-else
              type="button"
              class="inline-flex items-center gap-1.5 rounded-xl bg-stone-900/80 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-sm hover:bg-stone-900 transition-colors"
              @click="fileInput?.click()"
            >
              <ImagePlus class="h-3.5 w-3.5" />
              Ganti Banner
            </button>
          </div>
        </template>

        <!-- Empty Banner State -->
        <button
          v-else
          type="button"
          class="flex h-full w-full flex-col items-center justify-center gap-2 px-6 text-center text-stone-500 hover:bg-stone-200/50 transition-colors"
          @click="fileInput?.click()"
        >
          <div
            class="flex h-11 w-11 items-center justify-center rounded-full bg-white text-emerald-800 shadow-xs ring-1 ring-stone-200"
          >
            <ImagePlus class="h-5 w-5" />
          </div>
          <div>
            <p class="text-xs font-bold text-stone-800">Unggah Banner Acara</p>
            <p class="mt-0.5 text-[11px] text-stone-400">
              Rekomendasi lebar rasio 16:9 • JPG, PNG, WebP (Maks. 3MB)
            </p>
          </div>
        </button>
      </div>

      <div
        v-if="bannerError"
        class="border-t border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700"
      >
        {{ bannerError }}
      </div>
    </section>

    <!-- KPI Summary Row -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div class="rounded-2xl border border-stone-200/90 bg-white p-5">
        <div
          class="flex items-center justify-between text-xs font-medium text-stone-500"
        >
          <span>Tiket Terjual</span>
          <Users class="h-4 w-4 text-emerald-800" />
        </div>
        <p class="mt-2 text-2xl font-bold text-stone-900">
          {{ eventData.summary.ticketsSold }}
          <span class="text-sm font-normal text-stone-400"
            >/ {{ eventData.summary.totalQuota }}</span
          >
        </p>
      </div>

      <div class="rounded-2xl border border-stone-200/90 bg-white p-5">
        <div
          class="flex items-center justify-between text-xs font-medium text-stone-500"
        >
          <span>Dana Masuk Rekber</span>
          <Wallet class="h-4 w-4 text-emerald-800" />
        </div>
        <p class="mt-2 text-2xl font-bold text-emerald-800">
          {{ formatRupiah(eventData.summary.grossRevenue) }}
        </p>
      </div>

      <div class="rounded-2xl border border-stone-200/90 bg-white p-5">
        <div
          class="flex items-center justify-between text-xs font-medium text-stone-500"
        >
          <span>Jadwal Pencairan Rekber</span>
          <Calendar class="h-4 w-4 text-amber-600" />
        </div>
        <p class="mt-2 text-sm font-bold text-stone-900">
          Setelah {{ formatDateTime(eventData.endDatetime) }} WIB
        </p>
      </div>
    </div>

    <!-- Description & Location Grid -->
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      <!-- Deskripsi & Syarat Ketentuan (8 cols) -->
      <section
        class="rounded-2xl border border-stone-200/90 bg-white p-6 lg:col-span-8"
      >
        <div class="mb-4 border-b border-stone-100 pb-3.5">
          <h2 class="text-base font-bold text-stone-900">
            Deskripsi & Syarat Ketentuan
          </h2>
        </div>

        <div
          class="hivent-rich-content text-sm leading-relaxed text-stone-700"
          v-html="eventData.description"
        />
      </section>

      <!-- Info Waktu, Lokasi & Kontak (4 cols) -->
      <section
        class="rounded-2xl border border-stone-200/90 bg-white p-5 space-y-4 lg:col-span-4"
      >
        <h2 class="text-sm font-bold text-stone-900">Waktu & Lokasi</h2>

        <div class="space-y-3.5 text-xs">
          <div class="flex items-start gap-2.5">
            <Calendar class="mt-0.5 h-4 w-4 shrink-0 text-emerald-800" />
            <div>
              <p class="font-semibold text-stone-900">Mulai</p>
              <p class="text-stone-500">
                {{ formatDateTime(eventData.startDatetime) }} WIB
              </p>
              <p class="mt-1.5 font-semibold text-stone-900">Selesai</p>
              <p class="text-stone-500">
                {{ formatDateTime(eventData.endDatetime) }} WIB
              </p>
            </div>
          </div>

          <div
            class="border-t border-stone-100 pt-3.5 flex items-start gap-2.5"
          >
            <Globe
              v-if="eventData.locationType === 'online'"
              class="mt-0.5 h-4 w-4 shrink-0 text-emerald-800"
            />
            <MapPin v-else class="mt-0.5 h-4 w-4 shrink-0 text-emerald-800" />
            <div class="min-w-0">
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
                class="mt-0.5 leading-relaxed text-stone-500"
              >
                {{ eventData.address }}
              </p>
              <a
                v-if="eventData.mapsUrl"
                :href="eventData.mapsUrl"
                target="_blank"
                class="mt-1.5 inline-flex items-center gap-1 font-semibold text-emerald-800 hover:underline"
              >
                Buka di Google Maps
                <ExternalLink class="h-3 w-3" />
              </a>
            </div>
          </div>

          <div
            class="border-t border-stone-100 pt-3.5 flex items-start gap-2.5"
          >
            <Phone class="mt-0.5 h-4 w-4 shrink-0 text-emerald-800" />
            <div>
              <p class="font-semibold text-stone-900">Kontak Panitia</p>
              <p class="text-stone-600">{{ eventData.contactInfo }}</p>
            </div>
          </div>
        </div>
      </section>
    </div>

    <!-- BOTTOM SECTION: Kategori Tiket (Grid Kolom dengan Desain Robekan Tiket) -->
    <section class="space-y-4 pt-2">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <Ticket class="h-5 w-5 text-emerald-800" />
          <h2 class="text-base font-bold text-stone-900">
            Kategori & Kuota Tiket
          </h2>
        </div>
        <span
          class="rounded-lg bg-stone-200/70 px-2.5 py-1 text-xs font-semibold text-stone-700"
        >
          {{ eventData.tickets.length }} Jenis Tiket
        </span>
      </div>

      <div class="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        <div
          v-for="ticket in eventData.tickets"
          :key="ticket.id"
          class="flex flex-col overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-xs"
        >
          <!-- Bagian Atas Tiket -->
          <div class="flex-1 p-5">
            <div class="flex items-start justify-between gap-2">
              <span
                class="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800"
              >
                E-Ticket Pass
              </span>
              <span class="text-[11px] font-medium text-stone-400">
                Maks. {{ ticket.maxPurchase }}/order
              </span>
            </div>

            <h3 class="mt-3 line-clamp-2 text-base font-bold text-stone-900">
              {{ ticket.name }}
            </h3>

            <p
              class="mt-3 text-xl font-extrabold tracking-tight text-emerald-800"
            >
              {{ formatRupiah(ticket.price) }}
            </p>
          </div>

          <!-- Garis Sobekan Tiket (Perforation Divider + Coakan Kiri Kanan) -->
          <div class="relative flex items-center">
            <div
              class="h-5 w-5 -ml-2.5 shrink-0 rounded-full border border-stone-200/90 bg-stone-50"
            />
            <div class="w-full border-t-2 border-dashed border-stone-200" />
            <div
              class="h-5 w-5 -mr-2.5 shrink-0 rounded-full border border-stone-200/90 bg-stone-50"
            />
          </div>

          <!-- Bagian Sobekan Bawah (Stub Kuota) -->
          <div
            class="flex items-center justify-between bg-stone-50/60 px-5 py-3.5 text-xs"
          >
            <span class="font-medium text-stone-500">Kuota Terjual</span>
            <div class="flex items-center gap-2">
              <span class="font-bold text-stone-900">
                {{ ticket.sold }}
                <span class="font-normal text-stone-400"
                  >/ {{ ticket.quota }}</span
                >
              </span>
              <span
                class="rounded bg-stone-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-stone-700"
              >
                {{
                  ticket.quota > 0
                    ? Math.round((ticket.sold / ticket.quota) * 100)
                    : 0
                }}%
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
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
