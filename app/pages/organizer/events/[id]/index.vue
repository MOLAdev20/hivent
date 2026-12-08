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
  Users,
  Eye,
  EyeOff,
  Ban,
  FileText,
  QrCode,
  UserCheck,
  Layers,
  MoreVertical,
} from "@lucide/vue";
import { type EventCategory } from "#shared/constants/event";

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
    remainingQuota: number;
    checkedInCount: number;
  };
}

const route = useRoute();
const eventId = Number(route.params.id);
const headers = useRequestHeaders(["cookie"]);

const {
  data: eventData,
  refresh,
  error,
} = await useFetch<EventDetailResponse>(`/api/organizer/events/${eventId}`, {
  headers,
});

// Tab State & Directional Sliding-Fade Transition
const activeTab = ref<"detail" | "checkin">(
  route.query.tab === "checkin" ? "checkin" : "detail",
);
const transitionName = ref<"slide-left" | "slide-right">("slide-left");

const switchTab = (target: "detail" | "checkin") => {
  if (activeTab.value === target) return;
  transitionName.value = target === "checkin" ? "slide-left" : "slide-right";
  activeTab.value = target;
};

// Floating Action Menu State
const isActionMenuOpen = ref(false);
const actionMenuRef = ref<HTMLElement | null>(null);

const handleClickOutside = (e: MouseEvent) => {
  if (actionMenuRef.value && !actionMenuRef.value.contains(e.target as Node)) {
    isActionMenuOpen.value = false;
  }
};

onMounted(() => {
  document.addEventListener("click", handleClickOutside);
});

onUnmounted(() => {
  document.removeEventListener("click", handleClickOutside);
});

const occupancyPercent = computed(() => {
  if (!eventData.value?.summary.totalQuota) return 0;
  return Math.min(
    100,
    Math.round(
      (eventData.value.summary.ticketsSold /
        eventData.value.summary.totalQuota) *
        100,
    ),
  );
});

const checkInPercent = computed(() => {
  if (!eventData.value?.summary.ticketsSold) return 0;
  return Math.min(
    100,
    Math.round(
      (eventData.value.summary.checkedInCount /
        eventData.value.summary.ticketsSold) *
        100,
    ),
  );
});

// State Banner Once Upload & Preview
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
  isUpdatingStatus.value = true;
  isActionMenuOpen.value = false;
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
    isActionMenuOpen.value = false;
  }, 1200);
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
    <!-- Top Navigation & Header -->
    <div class="flex items-start justify-between gap-4">
      <div class="space-y-1.5">
        <NuxtLink
          to="/organizer/events"
          class="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-stone-900 transition-colors"
        >
          <ArrowLeft class="h-4 w-4" />
          Kembali ke Acara Saya
        </NuxtLink>

        <h1 class="text-2xl font-bold tracking-tight text-stone-900">
          {{ eventData.title }}
        </h1>
      </div>

      <!-- Floating Action Menu Trigger (Three Dots) -->
      <div ref="actionMenuRef" class="relative shrink-0 pt-5">
        <button
          type="button"
          aria-label="Menu Kontrol Acara"
          class="flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-600 shadow-2xs hover:bg-stone-50 hover:text-stone-900 transition-colors"
          @click.stop="isActionMenuOpen = !isActionMenuOpen"
        >
          <MoreVertical class="h-4 w-4" />
        </button>

        <!-- Dropdown Floating Menu -->
        <Transition
          enter-active-class="transition duration-150 ease-out"
          enter-from-class="opacity-0 scale-95 -translate-y-1"
          enter-to-class="opacity-100 scale-100 translate-y-0"
          leave-active-class="transition duration-100 ease-in"
          leave-from-class="opacity-100 scale-100 translate-y-0"
          leave-to-class="opacity-0 scale-95 -translate-y-1"
        >
          <div
            v-if="isActionMenuOpen"
            class="absolute right-0 z-30 mt-2 w-52 origin-top-right divide-y divide-stone-100 rounded-2xl border border-stone-200/90 bg-white p-1.5 shadow-lg"
          >
            <div class="space-y-0.5 pb-1">
              <button
                type="button"
                class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-stone-700 hover:bg-stone-100 transition-colors"
                @click="copyPublicLink"
              >
                <Check v-if="isCopied" class="h-4 w-4 text-emerald-700" />
                <Copy v-else class="h-4 w-4 text-stone-400" />
                {{ isCopied ? "Tautan Disalin!" : "Salin Link Acara" }}
              </button>

              <NuxtLink
                :to="`/events/${eventData.slug}`"
                target="_blank"
                class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 transition-colors"
                @click="isActionMenuOpen = false"
              >
                <ExternalLink class="h-4 w-4 text-stone-400" />
                Lihat Halaman Publik
              </NuxtLink>

              <NuxtLink
                :to="`/organizer/events/${eventData.id}/edit`"
                class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 transition-colors"
                @click="isActionMenuOpen = false"
              >
                <SquarePen class="h-4 w-4 text-stone-400" />
                Edit Info Acara
              </NuxtLink>
            </div>

            <div
              v-if="
                eventData.status === 'draft' || eventData.status === 'published'
              "
              class="pt-1"
            >
              <button
                v-if="eventData.status === 'draft'"
                type="button"
                :disabled="isUpdatingStatus"
                class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50 transition-colors"
                @click="changeStatus('published')"
              >
                <Eye class="h-4 w-4 text-emerald-700" />
                Publikasikan Acara
              </button>

              <button
                v-else-if="eventData.status === 'published'"
                type="button"
                :disabled="isUpdatingStatus"
                class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-amber-800 hover:bg-amber-50 disabled:opacity-50 transition-colors"
                @click="changeStatus('draft')"
              >
                <EyeOff class="h-4 w-4 text-amber-600" />
                Tarik ke Draft
              </button>
            </div>
          </div>
        </Transition>
      </div>
    </div>

    <!-- Tab Bar Navigation -->
    <div class="border-b border-stone-200">
      <nav class="flex gap-6" aria-label="Tabs">
        <button
          type="button"
          :class="[
            'relative inline-flex items-center gap-2 border-b-2 pb-3.5 text-sm font-semibold transition-colors',
            activeTab === 'detail'
              ? 'border-emerald-800 text-emerald-900'
              : 'border-transparent text-stone-500 hover:text-stone-800',
          ]"
          @click="switchTab('detail')"
        >
          <FileText class="h-4 w-4" />
          Detail Acara
        </button>

        <button
          type="button"
          :class="[
            'relative inline-flex items-center gap-2 border-b-2 pb-3.5 text-sm font-semibold transition-colors',
            activeTab === 'checkin'
              ? 'border-emerald-800 text-emerald-900'
              : 'border-transparent text-stone-500 hover:text-stone-800',
          ]"
          @click="switchTab('checkin')"
        >
          <QrCode class="h-4 w-4" />
          Check-in & Peserta
        </button>
      </nav>
    </div>

    <!-- Sliding Fade Tab Content -->
    <div class="overflow-x-hidden">
      <Transition :name="transitionName" mode="out-in">
        <!-- TAB 1: DETAIL ACARA -->
        <div v-if="activeTab === 'detail'" key="detail" class="space-y-6">
          <!-- TOP BANNER CARD (Full Fill Cover) -->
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

            <div
              class="relative flex h-56 w-full items-center justify-center overflow-hidden bg-stone-100 sm:h-72"
            >
              <img
                v-if="previewUrl || eventData.bannerUrl"
                :src="previewUrl || eventData.bannerUrl!"
                :alt="eventData.title"
                class="h-full w-full object-cover object-center"
              />

              <button
                v-else
                type="button"
                class="flex flex-col items-center justify-center gap-2 text-center text-stone-500 hover:text-stone-800 transition-colors"
                @click="fileInput?.click()"
              >
                <div
                  class="flex h-11 w-11 items-center justify-center rounded-full bg-white text-emerald-800 shadow-xs"
                >
                  <ImagePlus class="h-5 w-5" />
                </div>
                <span class="text-xs font-semibold text-stone-800"
                  >Pilih Gambar Banner Acara</span
                >
                <span class="text-[11px] text-stone-400"
                  >Rekomendasi 1280 × 720 px • Maks. 3MB</span
                >
              </button>

              <!-- Badge Preview Belum Disimpan -->
              <span
                v-if="previewUrl"
                class="absolute left-3 top-3 rounded-md bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-xs"
              >
                Preview Belum Disimpan
              </span>

              <!-- Overlay Action Controls (Bottom Right) -->
              <div
                v-if="previewUrl"
                class="absolute bottom-3 right-3 flex items-center gap-2 rounded-xl bg-white/95 p-1.5 shadow-sm backdrop-blur-xs"
              >
                <button
                  type="button"
                  :disabled="isUploadingBanner"
                  class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-50 transition-colors"
                  @click="uploadBanner"
                >
                  <Loader2
                    v-if="isUploadingBanner"
                    class="h-3.5 w-3.5 animate-spin"
                  />
                  <Upload v-else class="h-3.5 w-3.5" />
                  {{ isUploadingBanner ? "Mengunggah..." : "Simpan Banner" }}
                </button>
                <button
                  type="button"
                  :disabled="isUploadingBanner"
                  class="rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-600 hover:bg-stone-50"
                  @click="cancelPreview"
                >
                  Batal
                </button>
              </div>

              <button
                v-else-if="eventData.bannerUrl"
                type="button"
                class="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-xl border border-stone-200/90 bg-white/95 px-3 py-1.5 text-xs font-semibold text-stone-700 shadow-xs backdrop-blur-xs hover:bg-white transition-colors"
                @click="fileInput?.click()"
              >
                <ImagePlus class="h-3.5 w-3.5 text-emerald-800" />
                Ganti Banner
              </button>
            </div>

            <div
              v-if="bannerError"
              class="border-t border-rose-100 bg-rose-50 px-4 py-2 text-xs font-medium text-rose-600"
            >
              {{ bannerError }}
            </div>
          </section>

          <!-- TWO-COLUMN BODY BELOW BANNER -->
          <div class="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            <!-- LEFT COLUMN (7 Cols): Score Cards + Deskripsi Event -->
            <div class="space-y-6 lg:col-span-7">
              <!-- Operational Score Cards -->
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <!-- Card 1: Tiket Terjual -->
                <div
                  class="rounded-2xl border border-stone-200/90 bg-white p-4"
                >
                  <div
                    class="flex items-center justify-between text-xs font-medium text-stone-500"
                  >
                    <span>Tiket Terjual</span>
                    <Users class="h-4 w-4 text-emerald-800" />
                  </div>
                  <p class="mt-2 text-xl font-bold text-stone-900">
                    {{ eventData.summary.ticketsSold }}
                    <span class="text-xs font-normal text-stone-400"
                      >/ {{ eventData.summary.totalQuota }}</span
                    >
                  </p>
                  <p class="mt-1 text-[11px] font-medium text-emerald-800">
                    {{ occupancyPercent }}% kapasitas terisi
                  </p>
                </div>

                <!-- Card 2: Sisa Kuota -->
                <div
                  class="rounded-2xl border border-stone-200/90 bg-white p-4"
                >
                  <div
                    class="flex items-center justify-between text-xs font-medium text-stone-500"
                  >
                    <span>Sisa Kuota</span>
                    <Layers class="h-4 w-4 text-amber-600" />
                  </div>
                  <p class="mt-2 text-xl font-bold text-stone-900">
                    {{ eventData.summary.remainingQuota }}
                    <span class="text-xs font-normal text-stone-400"
                      >tiket</span
                    >
                  </p>
                  <p class="mt-1 text-[11px] text-stone-500">
                    {{
                      eventData.summary.remainingQuota === 0
                        ? "Semua tiket habis terjual"
                        : "Tersedia untuk publik"
                    }}
                  </p>
                </div>

                <!-- Card 3: Peserta Check-in -->
                <div
                  class="rounded-2xl border border-stone-200/90 bg-white p-4"
                >
                  <div
                    class="flex items-center justify-between text-xs font-medium text-stone-500"
                  >
                    <span>Sudah Check-in</span>
                    <UserCheck class="h-4 w-4 text-emerald-800" />
                  </div>
                  <p class="mt-2 text-xl font-bold text-emerald-800">
                    {{ eventData.summary.checkedInCount }}
                    <span class="text-xs font-normal text-stone-400"
                      >/ {{ eventData.summary.ticketsSold }}</span
                    >
                  </p>
                  <p class="mt-1 text-[11px] text-stone-500">
                    {{ checkInPercent }}% peserta hadir
                  </p>
                </div>
              </div>

              <!-- Deskripsi & Syarat Ketentuan (Rich Text Output) -->
              <section
                class="rounded-2xl border border-stone-200/90 bg-white p-6"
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
            </div>

            <!-- RIGHT COLUMN (5 Cols): Waktu & Lokasi + Daftar Tiket Bergelombang -->
            <div class="space-y-6 lg:col-span-5">
              <!-- Info Waktu, Lokasi & Kontak -->
              <section
                class="rounded-2xl border border-stone-200/90 bg-white p-5 space-y-4"
              >
                <h2 class="text-sm font-bold text-stone-900">Waktu & Lokasi</h2>

                <div class="space-y-3.5 text-xs">
                  <div class="flex items-start gap-2.5">
                    <Calendar
                      class="mt-0.5 h-4 w-4 shrink-0 text-emerald-800"
                    />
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
                    <MapPin
                      v-else
                      class="mt-0.5 h-4 w-4 shrink-0 text-emerald-800"
                    />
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

              <!-- Kategori Tiket (Layout Ke Bawah dengan Desain Robekan Bergelombang) -->
              <section
                class="rounded-2xl border border-stone-200/90 bg-white p-5 space-y-4"
              >
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-2">
                    <Ticket class="h-4 w-4 text-emerald-800" />
                    <h2 class="text-sm font-bold text-stone-900">
                      Tiket Dijual
                    </h2>
                  </div>
                  <span class="text-xs text-stone-500"
                    >{{ eventData.tickets.length }} kategori</span
                  >
                </div>

                <div class="space-y-3.5">
                  <div
                    v-for="ticket in eventData.tickets"
                    :key="ticket.id"
                    class="ticket-stub relative flex items-stretch overflow-hidden rounded-xl border border-stone-200/90 bg-stone-50/70 transition-colors hover:border-emerald-700/40 hover:bg-emerald-50/30"
                  >
                    <!-- Left Accent Strip -->
                    <div class="w-1.5 shrink-0 bg-emerald-800" />

                    <!-- Ticket Main Info -->
                    <div class="flex-1 p-3.5 pr-4">
                      <h3 class="text-sm font-bold text-stone-900">
                        {{ ticket.name }}
                      </h3>
                      <p class="mt-0.5 text-[11px] text-stone-500">
                        Maks. {{ ticket.maxPurchase }} tiket / transaksi
                      </p>
                      <p class="mt-2.5 text-sm font-extrabold text-emerald-800">
                        {{ formatRupiah(ticket.price) }}
                      </p>
                    </div>

                    <!-- Wavy Perforated Tear Divider -->
                    <div
                      class="ticket-wavy-divider relative flex w-4 shrink-0 flex-col items-center justify-center"
                    >
                      <span class="ticket-notch-top" />
                      <div
                        class="h-full border-l-2 border-dashed border-stone-300"
                      />
                      <span class="ticket-notch-bottom" />
                    </div>

                    <!-- Right Stub: Quota -->
                    <div
                      class="flex w-24 shrink-0 flex-col items-center justify-center bg-white/80 px-2.5 py-3 text-center"
                    >
                      <span
                        class="text-[10px] font-medium uppercase tracking-wider text-stone-400"
                        >Terjual</span
                      >
                      <p class="mt-0.5 text-sm font-extrabold text-stone-900">
                        {{ ticket.sold
                        }}<span class="text-xs font-normal text-stone-400"
                          >/{{ ticket.quota }}</span
                        >
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              <!-- Danger Zone: Batalkan Acara -->
              <div
                v-if="
                  eventData.status !== 'cancelled' &&
                  eventData.status !== 'completed'
                "
              >
                <button
                  type="button"
                  :disabled="isUpdatingStatus"
                  class="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/60 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
                  @click="changeStatus('cancelled')"
                >
                  <Ban class="h-3.5 w-3.5" />
                  Batalkan Acara Ini
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- TAB 2: CHECK-IN & PESERTA -->
        <div v-else key="checkin">
          <OrganizerEventCheckInTab :event-id="eventId" />
        </div>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
/* Desain Robekan Bergelombang & Notch pada Kartu Tiket */
.ticket-wavy-divider::before {
  content: "";
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 8px;
  transform: translateX(-50%);
  background-image: radial-gradient(
    circle at 0 6px,
    transparent 4px,
    #e7e5e4 4.5px,
    transparent 5px
  );
  background-size: 8px 12px;
  background-repeat: repeat-y;
  opacity: 0.7;
  pointer-events: none;
}

.ticket-notch-top,
.ticket-notch-bottom {
  position: absolute;
  left: 50%;
  width: 14px;
  height: 14px;
  border-radius: 9999px;
  background-color: #ffffff;
  border: 1px solid #e7e5e4;
  transform: translateX(-50%);
  z-index: 1;
}

.ticket-notch-top {
  top: -8px;
}

.ticket-notch-bottom {
  bottom: -8px;
}

/* Transisi Sliding Fade antar Tab */
.slide-left-enter-active,
.slide-left-leave-active,
.slide-right-enter-active,
.slide-right-leave-active {
  transition:
    opacity 0.24s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}

.slide-left-enter-from {
  opacity: 0;
  transform: translateX(24px);
}
.slide-left-leave-to {
  opacity: 0;
  transform: translateX(-24px);
}

.slide-right-enter-from {
  opacity: 0;
  transform: translateX(-24px);
}
.slide-right-leave-to {
  opacity: 0;
  transform: translateX(24px);
}

/* Styling untuk merender HTML hasil Quill.js */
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
