<script setup lang="ts">
import {
  ArrowLeft,
  Mail,
  Phone,
  Calendar,
  MapPin,
  Landmark,
  ChevronRight,
  ImageOff,
} from "@lucide/vue";

definePageMeta({
  layout: "admin",
  middleware: "admin",
});

interface OrganizerDetailResponse {
  user: {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    role: string;
    createdAt: string;
  };
  profile: {
    brandName: string;
    contactPhone: string;
    bio: string | null;
    bankName: string;
    accountNumber: string;
    accountHolderName: string;
  } | null;
  summary: {
    eventsCount: number;
    totalRevenue: number;
  };
  events: Array<{
    id: number;
    title: string;
    bannerUrl: string | null;
    category: string;
    startDatetime: string;
    endDatetime: string;
    locationType: "offline" | "online";
    venueName: string | null;
    city: string | null;
    status: "draft" | "published" | "completed" | "cancelled";
  }>;
}

const route = useRoute();
const userId = route.params.id;
const headers = useRequestHeaders(["cookie"]);

const { data } = await useFetch<OrganizerDetailResponse>(
  `/api/admin/users/organizers/${userId}`,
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

const formatCurrency = (val: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(val || 0);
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
    <div>
      <NuxtLink
        to="/admin/users/organizers"
        class="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900"
      >
        <ArrowLeft class="h-4 w-4" />
        Kembali ke Akun EO
      </NuxtLink>
    </div>

    <!-- Profil EO Card -->
    <div class="rounded-2xl border border-stone-200/90 bg-white p-6 space-y-5">
      <div
        class="flex flex-col justify-between gap-5 sm:flex-row sm:items-center"
      >
        <div class="flex items-center gap-4">
          <div
            class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-800 text-lg font-bold text-white"
          >
            {{ getInitials(data.profile?.brandName || data.user.name) }}
          </div>
          <div>
            <div class="flex items-center gap-2">
              <h1 class="text-xl font-bold text-stone-900">
                {{ data.profile?.brandName || data.user.name }}
              </h1>
              <span
                class="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800"
              >
                Event Organizer
              </span>
            </div>

            <div
              class="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-600"
            >
              <span
                >PIC: <strong>{{ data.user.name }}</strong></span
              >
              <span class="inline-flex items-center gap-1.5">
                <Mail class="h-3.5 w-3.5 text-stone-400" />
                {{ data.user.email }}
              </span>
              <span class="inline-flex items-center gap-1.5">
                <Phone class="h-3.5 w-3.5 text-stone-400" />
                {{ data.profile?.contactPhone || data.user.phone || "-" }}
              </span>
            </div>
          </div>
        </div>

        <div
          class="flex shrink-0 items-center gap-4 rounded-xl border border-stone-200/80 bg-stone-50/70 px-4 py-3 text-xs"
        >
          <div>
            <p class="text-[11px] text-stone-500">Total Acara</p>
            <p class="font-extrabold text-stone-900">
              {{ data.summary.eventsCount }}
            </p>
          </div>
          <div class="h-7 w-px bg-stone-200" />
          <div>
            <p class="text-[11px] text-stone-500">Omzet Tiket</p>
            <p class="font-extrabold text-emerald-800">
              {{ formatCurrency(data.summary.totalRevenue) }}
            </p>
          </div>
        </div>
      </div>

      <!-- Rekening Bank & Bio -->
      <div
        class="grid grid-cols-1 gap-4 border-t border-stone-100 pt-4 text-xs sm:grid-cols-2"
      >
        <div class="rounded-xl bg-stone-50/80 p-3.5">
          <p class="font-bold text-stone-800">Rekening Pencairan Dana</p>
          <div v-if="data.profile" class="mt-1.5 space-y-0.5 text-stone-600">
            <p
              class="inline-flex items-center gap-1.5 font-semibold text-stone-900"
            >
              <Landmark class="h-3.5 w-3.5 text-emerald-800" />
              {{ data.profile.bankName }} —
              <span class="font-mono">{{ data.profile.accountNumber }}</span>
            </p>
            <p>a.n. {{ data.profile.accountHolderName }}</p>
          </div>
          <p v-else class="mt-1 text-stone-500">
            EO belum melengkapi profil rekening bank.
          </p>
        </div>

        <div class="rounded-xl bg-stone-50/80 p-3.5">
          <p class="font-bold text-stone-800">Deskripsi Penyelenggara</p>
          <p class="mt-1.5 leading-relaxed text-stone-600">
            {{ data.profile?.bio || "Tidak ada deskripsi profil." }}
          </p>
        </div>
      </div>
    </div>

    <!-- Daftar Acara Milik EO (Clickable -> /admin/events/[id]) -->
    <div class="space-y-3.5">
      <div class="flex items-center justify-between">
        <h2 class="text-base font-bold text-stone-900">Acara yang Dikelola</h2>
        <span class="text-xs text-stone-500"
          >Klik acara untuk membuka detail & moderasi</span
        >
      </div>

      <div
        v-if="data.events.length === 0"
        class="rounded-2xl border border-dashed border-stone-300 bg-white py-14 text-center text-xs text-stone-500"
      >
        EO ini belum membuat acara apa pun.
      </div>

      <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <NuxtLink
          v-for="ev in data.events"
          :key="ev.id"
          :to="`/admin/events/${ev.id}`"
          class="group overflow-hidden rounded-2xl border border-stone-200/90 bg-white transition-all hover:-translate-y-0.5 hover:border-emerald-700/80 hover:shadow-md"
        >
          <div class="relative h-36 w-full bg-stone-100">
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

            <span
              :class="[
                'absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 backdrop-blur-xs',
                statusLabelMap[ev.status].classes,
              ]"
            >
              {{ statusLabelMap[ev.status].label }}
            </span>
          </div>

          <div class="p-4">
            <h3
              class="line-clamp-1 text-sm font-bold text-stone-900 group-hover:text-emerald-900"
            >
              {{ ev.title }}
            </h3>
            <div class="mt-2 space-y-1 text-[11px] text-stone-500">
              <p class="flex items-center gap-1.5">
                <Calendar class="h-3.5 w-3.5 shrink-0 text-emerald-800" />
                {{ formatDateTime(ev.startDatetime) }} WIB
              </p>
              <p class="flex items-center gap-1.5 line-clamp-1">
                <MapPin class="h-3.5 w-3.5 shrink-0 text-emerald-800" />
                {{
                  ev.locationType === "online"
                    ? "Online Event"
                    : [ev.venueName, ev.city].filter(Boolean).join(", ") || "-"
                }}
              </p>
            </div>

            <div
              class="mt-3 flex items-center justify-end border-t border-stone-100 pt-2.5 text-xs font-semibold text-emerald-800"
            >
              <span>Kelola Acara</span>
              <ChevronRight
                class="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              />
            </div>
          </div>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
