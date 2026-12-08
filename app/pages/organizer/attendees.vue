<script setup lang="ts">
import {
  QrCode,
  Search,
  CheckCircle2,
  XCircle,
  Camera,
  CameraOff,
  Users,
  UserCheck,
  Clock,
  Loader2,
  ScanLine,
} from "@lucide/vue";

definePageMeta({
  layout: "organizer",
  middleware: "organizer",
});

interface AttendeeTicket {
  id: number;
  ticketCode: string;
  attendeeName: string;
  status: "valid" | "used" | "cancelled";
  checkedInAt: string | null;
  createdAt: string;
  orderCode: string;
  customerEmail: string;
  customerPhone: string;
  ticketTypeName: string;
  eventId: number;
  eventTitle: string;
}

const headers = useRequestHeaders(["cookie"]);

const [{ data: events }, { data: attendees, refresh: refreshAttendees }] =
  await Promise.all([
    useFetch<Array<{ id: number; title: string }>>("/api/organizer/events", {
      headers,
      default: () => [],
    }),
    useFetch<AttendeeTicket[]>("/api/organizer/attendees", {
      headers,
      default: () => [],
    }),
  ]);

const selectedEventId = ref<number | "all">("all");
const searchQuery = ref("");
const manualCode = ref("");
const isCheckingIn = ref(false);

const scanFeedback = ref<{
  type: "success" | "error";
  title: string;
  detail: string;
} | null>(null);

// Camera QR Scanner state
const isCameraOpen = ref(false);
const videoRef = ref<HTMLVideoElement | null>(null);
let mediaStream: MediaStream | null = null;
let scanInterval: ReturnType<typeof setInterval> | null = null;

const filteredAttendees = computed(() => {
  return attendees.value.filter((item) => {
    const matchEvent =
      selectedEventId.value === "all" || item.eventId === selectedEventId.value;
    const kw = searchQuery.value.toLowerCase().trim();
    const matchSearch =
      !kw ||
      item.attendeeName.toLowerCase().includes(kw) ||
      item.ticketCode.toLowerCase().includes(kw) ||
      item.orderCode.toLowerCase().includes(kw) ||
      item.customerEmail.toLowerCase().includes(kw);

    return matchEvent && matchSearch;
  });
});

const stats = computed(() => {
  const list = filteredAttendees.value;
  const total = list.length;
  const checkedIn = list.filter((i) => i.status === "used").length;
  return {
    total,
    checkedIn,
    remaining: Math.max(0, total - checkedIn),
  };
});

const processCheckIn = async (code: string) => {
  const cleanCode = code.trim();
  if (!cleanCode || isCheckingIn.value) return;

  isCheckingIn.value = true;
  scanFeedback.value = null;

  try {
    const res = await $fetch<{
      success: boolean;
      ticket: {
        ticketCode: string;
        attendeeName: string;
        ticketTypeName: string;
        eventTitle: string;
      };
    }>("/api/organizer/check-in", {
      method: "POST",
      body: { ticketCode: cleanCode },
    });

    scanFeedback.value = {
      type: "success",
      title: `Check-in Berhasil • ${res.ticket.attendeeName}`,
      detail: `${res.ticket.ticketTypeName} (${res.ticket.ticketCode}) — ${res.ticket.eventTitle}`,
    };
    manualCode.value = "";
    await refreshAttendees();
  } catch (err: any) {
    scanFeedback.value = {
      type: "error",
      title: "Check-in Ditolak",
      detail:
        err?.data?.statusMessage ||
        err?.data?.message ||
        "Kode tiket tidak valid.",
    };
  } finally {
    isCheckingIn.value = false;
  }
};

const stopCamera = () => {
  if (scanInterval) {
    clearInterval(scanInterval);
    scanInterval = null;
  }
  if (mediaStream) {
    mediaStream.getTracks().forEach((t) => t.stop());
    mediaStream = null;
  }
  isCameraOpen.value = false;
};

const startCamera = async () => {
  scanFeedback.value = null;
  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" },
    });
    isCameraOpen.value = true;
    await nextTick();

    if (videoRef.value) {
      videoRef.value.srcObject = mediaStream;
      await videoRef.value.play();
    }

    if ("BarcodeDetector" in window) {
      // @ts-expect-error BarcodeDetector API browser
      const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
      scanInterval = setInterval(async () => {
        if (!videoRef.value || isCheckingIn.value) return;
        try {
          const barcodes = await detector.detect(videoRef.value);
          if (barcodes.length > 0 && barcodes[0]?.rawValue) {
            const detected = barcodes[0].rawValue;
            stopCamera();
            await processCheckIn(detected);
          }
        } catch {
          // Abaikan frame gagal deteksi
        }
      }, 600);
    } else {
      scanFeedback.value = {
        type: "error",
        title: "Scanner Kamera Otomatis Tidak Didukung Browser Ini",
        detail:
          "Gunakan Chrome/Edge terbaru atau masukkan kode tiket TKT-... di kolom sebelah kiri.",
      };
    }
  } catch {
    scanFeedback.value = {
      type: "error",
      title: "Akses Kamera Ditolak",
      detail:
        "Izinkan akses kamera pada browser atau ketik kode tiket secara manual.",
    };
  }
};

onUnmounted(() => stopCamera());

const formatTime = (iso: string | null) => {
  if (!iso) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
};
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-stone-900">
        Check-in & Peserta
      </h1>
      <p class="mt-1 text-sm text-stone-500">
        Pindai QR Code e-ticket peserta atau verifikasi kehadiran secara manual
        di pintu masuk.
      </p>
    </div>

    <!-- Split Scanner & Manual Check-in Box -->
    <div
      class="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xs"
    >
      <div
        class="grid grid-cols-1 divide-y divide-stone-200 lg:grid-cols-12 lg:divide-x lg:divide-y-0"
      >
        <!-- Left Side: Manual Code Input & Feedback (7 Cols) -->
        <div class="flex flex-col justify-between p-5 lg:col-span-7 space-y-4">
          <div class="space-y-4">
            <div class="flex items-center gap-3">
              <div
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800"
              >
                <QrCode class="h-5 w-5" />
              </div>
              <div>
                <h2 class="text-sm font-bold text-stone-900">
                  Verifikasi E-Ticket Masuk
                </h2>
                <p class="text-xs text-stone-500">
                  Ketik kode
                  <code class="font-mono font-semibold text-stone-700"
                    >TKT-...</code
                  >
                  atau arahkan QR Code ke kamera di sebelah kanan.
                </p>
              </div>
            </div>

            <!-- Manual Input Form -->
            <form
              class="flex flex-col gap-2.5 sm:flex-row"
              @submit.prevent="processCheckIn(manualCode)"
            >
              <input
                v-model="manualCode"
                type="text"
                placeholder="Masukkan kode tiket (contoh: TKT-A1B2C3D4E5)"
                class="flex-1 rounded-xl border border-stone-200 bg-stone-50/60 px-3.5 py-2.5 font-mono text-sm uppercase text-stone-900 placeholder:normal-case placeholder:font-sans placeholder:text-stone-400 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              />
              <button
                type="submit"
                :disabled="isCheckingIn || !manualCode.trim()"
                class="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-50 transition-colors"
              >
                <Loader2 v-if="isCheckingIn" class="h-4 w-4 animate-spin" />
                Validasi Tiket
              </button>
            </form>
          </div>

          <!-- Feedback Banner -->
          <div
            v-if="scanFeedback"
            :class="[
              'flex items-start gap-3 rounded-xl border p-3.5 text-xs',
              scanFeedback.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                : 'border-rose-200 bg-rose-50 text-rose-950',
            ]"
          >
            <CheckCircle2
              v-if="scanFeedback.type === 'success'"
              class="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
            />
            <XCircle v-else class="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <p class="font-bold">{{ scanFeedback.title }}</p>
              <p class="mt-0.5 opacity-85">{{ scanFeedback.detail }}</p>
            </div>
          </div>

          <div
            v-else
            class="rounded-xl border border-dashed border-stone-200 bg-stone-50/70 px-3.5 py-2.5 text-[11px] text-stone-500"
          >
            Status validasi akan tampil di sini. Tiket yang sudah check-in
            otomatis terkunci agar tidak dapat dipakai ulang.
          </div>
        </div>

        <!-- Right Side: Camera Scanner Module (5 Cols) -->
        <div
          class="flex flex-col justify-between bg-stone-50/60 p-5 lg:col-span-5"
        >
          <div class="flex items-center justify-between gap-2 pb-3">
            <span
              class="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-600"
            >
              <ScanLine class="h-4 w-4 text-emerald-800" />
              Kamera Scanner
            </span>

            <button
              v-if="!isCameraOpen"
              type="button"
              class="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 transition-colors"
              @click="startCamera"
            >
              <Camera class="h-3.5 w-3.5" />
              Nyalakan Kamera
            </button>
            <button
              v-else
              type="button"
              class="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
              @click="stopCamera"
            >
              <CameraOff class="h-3.5 w-3.5" />
              Matikan
            </button>
          </div>

          <!-- Viewfinder Box -->
          <div
            class="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-xl border border-stone-200 bg-stone-900"
          >
            <video
              v-show="isCameraOpen"
              ref="videoRef"
              class="h-full w-full object-cover"
              playsinline
              muted
            />

            <!-- Target Frame Overlay when Camera Active -->
            <div
              v-if="isCameraOpen"
              class="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <div
                class="h-32 w-32 rounded-2xl border-2 border-emerald-400/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]"
              />
            </div>

            <!-- Idle Placeholder when Camera Off -->
            <div
              v-if="!isCameraOpen"
              class="flex flex-col items-center px-4 text-center text-stone-400"
            >
              <div
                class="flex h-10 w-10 items-center justify-center rounded-full bg-stone-800 text-stone-300"
              >
                <Camera class="h-5 w-5" />
              </div>
              <p class="mt-2 text-xs font-medium text-stone-300">
                Kamera Belum Aktif
              </p>
              <p class="mt-0.5 text-[11px] text-stone-500">
                Klik "Nyalakan Kamera" untuk memindai QR Code dari layar HP
                peserta.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Summary Metrics -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div class="rounded-2xl border border-stone-200 bg-white p-4">
        <div class="flex items-center justify-between text-xs text-stone-500">
          <span>Total Tiket Terbit</span>
          <Users class="h-4 w-4 text-stone-400" />
        </div>
        <p class="mt-1.5 text-2xl font-bold text-stone-900">
          {{ stats.total }}
        </p>
      </div>

      <div class="rounded-2xl border border-stone-200 bg-white p-4">
        <div class="flex items-center justify-between text-xs text-stone-500">
          <span>Sudah Check-in</span>
          <UserCheck class="h-4 w-4 text-emerald-700" />
        </div>
        <p class="mt-1.5 text-2xl font-bold text-emerald-800">
          {{ stats.checkedIn }}
        </p>
      </div>

      <div class="rounded-2xl border border-stone-200 bg-white p-4">
        <div class="flex items-center justify-between text-xs text-stone-500">
          <span>Belum Hadir</span>
          <Clock class="h-4 w-4 text-amber-600" />
        </div>
        <p class="mt-1.5 text-2xl font-bold text-stone-900">
          {{ stats.remaining }}
        </p>
      </div>
    </div>

    <!-- Filter & Search -->
    <div
      class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <select
        v-model="selectedEventId"
        class="rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm text-stone-800 focus:border-emerald-700 focus:outline-none"
      >
        <option value="all">Semua Acara</option>
        <option v-for="ev in events" :key="ev.id" :value="ev.id">
          {{ ev.title }}
        </option>
      </select>

      <div class="relative w-full sm:w-72">
        <Search
          class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
        />
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Cari nama, kode tiket, atau order..."
          class="w-full rounded-xl border border-stone-200 bg-white py-2 pl-9 pr-3 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none"
        />
      </div>
    </div>

    <!-- Attendees Table -->
    <div class="overflow-hidden rounded-2xl border border-stone-200 bg-white">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead
            class="border-b border-stone-200 bg-stone-50 text-xs font-semibold uppercase tracking-wider text-stone-500"
          >
            <tr>
              <th class="px-4 py-3">Kode Tiket</th>
              <th class="px-4 py-3">Pemegang Tiket</th>
              <th class="px-4 py-3">Acara & Kategori</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-stone-100">
            <tr v-if="filteredAttendees.length === 0">
              <td
                colspan="5"
                class="px-4 py-10 text-center text-xs text-stone-500"
              >
                Belum ada peserta terdaftar untuk filter ini.
              </td>
            </tr>
            <tr
              v-for="item in filteredAttendees"
              :key="item.id"
              class="hover:bg-stone-50/70"
            >
              <td
                class="px-4 py-3.5 font-mono text-xs font-bold text-stone-900"
              >
                {{ item.ticketCode }}
                <span class="block text-[10px] font-normal text-stone-400">{{
                  item.orderCode
                }}</span>
              </td>
              <td class="px-4 py-3.5">
                <p class="font-semibold text-stone-900">
                  {{ item.attendeeName }}
                </p>
                <p class="text-xs text-stone-500">
                  {{ item.customerEmail }} • {{ item.customerPhone }}
                </p>
              </td>
              <td class="px-4 py-3.5">
                <p class="font-medium text-stone-800">{{ item.eventTitle }}</p>
                <span
                  class="inline-block rounded bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600"
                >
                  {{ item.ticketTypeName }}
                </span>
              </td>
              <td class="px-4 py-3.5">
                <span
                  v-if="item.status === 'used'"
                  class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800"
                >
                  <CheckCircle2 class="h-3.5 w-3.5" />
                  Hadir ({{ formatTime(item.checkedInAt) }})
                </span>
                <span
                  v-else-if="item.status === 'valid'"
                  class="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800"
                >
                  Belum Check-in
                </span>
                <span
                  v-else
                  class="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700"
                >
                  Dibatalkan
                </span>
              </td>
              <td class="px-4 py-3.5 text-right">
                <button
                  v-if="item.status === 'valid'"
                  type="button"
                  :disabled="isCheckingIn"
                  class="rounded-lg border border-emerald-700/30 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
                  @click="processCheckIn(item.ticketCode)"
                >
                  Check-in
                </button>
                <span v-else class="text-xs text-stone-400">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
