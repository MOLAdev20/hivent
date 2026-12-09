<script setup lang="ts">
import {
  ArrowLeft,
  Calendar,
  MapPin,
  User,
  Phone,
  ExternalLink,
  Ban,
  CheckCircle2,
  Loader2,
  ImageOff,
  FileText,
  Users,
  Receipt,
  Search,
  Ticket,
  Clock,
  ShieldCheck,
  QrCode,
  ChevronRight,
  RotateCcw,
  AlertTriangle,
  X,
} from "@lucide/vue";

definePageMeta({
  layout: "admin",
  middleware: "admin",
});

type TabKey = "detail" | "attendees" | "orders";

interface AdminEventDetail {
  id: number;
  title: string;
  slug: string;
  bannerUrl: string | null;
  category: string;
  description: string;
  termsAndConditions: string | null;
  contactInfo: string;
  startDatetime: string;
  endDatetime: string;
  locationType: "offline" | "online";
  venueName: string | null;
  address: string | null;
  city: string | null;
  mapsUrl: string | null;
  status: "draft" | "published" | "completed" | "cancelled";
  organizerDisplay: string;
  organizerEmail: string;
  tickets: Array<{
    id: number;
    name: string;
    price: string;
    quota: number;
    sold: number;
  }>;
  summary: {
    ticketsSold: number;
    totalQuota: number;
    totalRevenue: number;
    heldEscrow: number;
  };
}

interface AttendeesResponse {
  summary: {
    totalTickets: number;
    checkedInCount: number;
    validCount: number;
  };
  attendees: Array<{
    id: number;
    ticketCode: string;
    attendeeName: string;
    status: "valid" | "used" | "cancelled";
    checkedInAt: string | null;
    createdAt: string;
    orderCode: string;
    customerEmail: string;
    customerPhone: string;
    ticketTypeId: number;
    ticketTypeName: string;
    ticketPrice: string;
  }>;
}

interface OrdersResponse {
  summary: {
    totalOrders: number;
    paidOrdersCount: number;
    grossRevenue: number;
    heldAmount: number;
    releasedAmount: number;
    refundedAmount: number;
  };
  orders: Array<{
    id: number;
    orderCode: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    totalAmount: string;
    paymentStatus: "pending" | "paid" | "expired" | "failed";
    escrowStatus: "none" | "held" | "released" | "refunded";
    paymentMethod: string | null;
    paidAt: string | null;
    createdAt: string;
    items: Array<{
      id: number;
      ticketName: string;
      quantity: number;
      unitPrice: string;
      subtotal: string;
    }>;
  }>;
}

const route = useRoute();
const eventId = route.params.id;
const headers = useRequestHeaders(["cookie"]);

const { data: ev, refresh: refreshDetail } = await useFetch<AdminEventDetail>(
  `/api/admin/events/${eventId}`,
  { headers },
);

const tabs: Array<{ key: TabKey; label: string; icon: any }> = [
  { key: "detail", label: "Detail Acara", icon: FileText },
  { key: "attendees", label: "Peserta Acara", icon: Users },
  { key: "orders", label: "Penjualan Tiket", icon: Receipt },
];

const activeTab = ref<TabKey>("detail");
const slideDirection = ref<"slide-left" | "slide-right">("slide-left");

// State tab Peserta
const attendeesData = ref<AttendeesResponse | null>(null);
const isLoadingAttendees = ref(false);
const attendeeSearch = ref("");
const attendeeTicketFilter = ref<"all" | number>("all");
const attendeeStatusFilter = ref<"all" | "valid" | "used" | "cancelled">("all");

// State tab Penjualan Tiket
const ordersData = ref<OrdersResponse | null>(null);
const isLoadingOrders = ref(false);
const orderSearch = ref("");
const orderStatusFilter = ref<
  "all" | "paid" | "pending" | "expired" | "refunded"
>("all");
const refundingOrderId = ref<number | null>(null);

const fetchAttendees = async () => {
  isLoadingAttendees.value = true;
  try {
    attendeesData.value = await $fetch<AttendeesResponse>(
      `/api/admin/events/${eventId}/attendees`,
    );
  } finally {
    isLoadingAttendees.value = false;
  }
};

const fetchOrders = async () => {
  isLoadingOrders.value = true;
  try {
    ordersData.value = await $fetch<OrdersResponse>(
      `/api/admin/events/${eventId}/orders`,
    );
  } finally {
    isLoadingOrders.value = false;
  }
};

const switchTab = async (target: TabKey) => {
  if (target === activeTab.value) return;

  const currentIdx = tabs.findIndex((t) => t.key === activeTab.value);
  const targetIdx = tabs.findIndex((t) => t.key === target);
  slideDirection.value = targetIdx > currentIdx ? "slide-left" : "slide-right";
  activeTab.value = target;

  if (target === "attendees" && !attendeesData.value) {
    await fetchAttendees();
  } else if (target === "orders" && !ordersData.value) {
    await fetchOrders();
  }
};

const goToTicketAttendees = async (ticketTypeId: number) => {
  attendeeTicketFilter.value = ticketTypeId;
  attendeeStatusFilter.value = "all";
  attendeeSearch.value = "";
  await switchTab("attendees");
};

// Refund satuan per order di tab Penjualan Tiket
const refundSingleOrder = async (ord: OrdersResponse["orders"][number]) => {
  const ok = confirm(
    `Proses refund pesanan ${ord.orderCode} senilai ${formatCurrency(ord.totalAmount)} atas nama ${ord.customerName}? E-Ticket terkait akan otomatis dibatalkan.`,
  );
  if (!ok) return;

  refundingOrderId.value = ord.id;
  try {
    await $fetch(`/api/admin/orders/${ord.id}/refund`, {
      method: "POST",
    });
    await Promise.all([
      fetchOrders(),
      refreshDetail(),
      attendeesData.value ? fetchAttendees() : Promise.resolve(),
    ]);
  } catch (err: any) {
    alert(err?.data?.statusMessage || "Gagal memproses refund pesanan.");
  } finally {
    refundingOrderId.value = null;
  }
};

// Filtered Attendees
const filteredAttendees = computed(() => {
  const list = attendeesData.value?.attendees ?? [];
  return list.filter((a) => {
    const matchTicket =
      attendeeTicketFilter.value === "all" ||
      a.ticketTypeId === attendeeTicketFilter.value;
    const matchStatus =
      attendeeStatusFilter.value === "all" ||
      a.status === attendeeStatusFilter.value;
    const kw = attendeeSearch.value.toLowerCase().trim();
    const matchKw =
      !kw ||
      a.ticketCode.toLowerCase().includes(kw) ||
      a.attendeeName.toLowerCase().includes(kw);

    return matchTicket && matchStatus && matchKw;
  });
});

// Filtered Orders
const filteredOrders = computed(() => {
  const list = ordersData.value?.orders ?? [];
  return list.filter((o) => {
    const matchStatus =
      orderStatusFilter.value === "all"
        ? true
        : orderStatusFilter.value === "refunded"
          ? o.escrowStatus === "refunded"
          : o.paymentStatus === orderStatusFilter.value &&
            o.escrowStatus !== "refunded";

    const kw = orderSearch.value.toLowerCase().trim();
    const matchKw =
      !kw ||
      o.orderCode.toLowerCase().includes(kw) ||
      o.customerName.toLowerCase().includes(kw) ||
      o.customerEmail.toLowerCase().includes(kw);
    return matchStatus && matchKw;
  });
});

// Modal Konfirmasi Batalkan Acara + Opsi Refund Massal
const isCancelModalOpen = ref(false);
const refundHeldOnCancel = ref(true);
const isUpdatingStatus = ref(false);

const openCancelModal = () => {
  refundHeldOnCancel.value = (ev.value?.summary.heldEscrow ?? 0) > 0;
  isCancelModalOpen.value = true;
};

const confirmCancelEvent = async () => {
  isUpdatingStatus.value = true;
  try {
    await $fetch(`/api/admin/events/${eventId}/status`, {
      method: "PATCH",
      body: {
        status: "cancelled",
        refundHeldOrders: refundHeldOnCancel.value,
      },
    });
    isCancelModalOpen.value = false;
    await Promise.all([
      refreshDetail(),
      ordersData.value ? fetchOrders() : Promise.resolve(),
      attendeesData.value ? fetchAttendees() : Promise.resolve(),
    ]);
  } catch (err: any) {
    alert(err?.data?.statusMessage || "Gagal membatalkan acara.");
  } finally {
    isUpdatingStatus.value = false;
  }
};

const reactivateEvent = async () => {
  if (!confirm("Tayangkan kembali acara ini ke katalog publik?")) return;
  isUpdatingStatus.value = true;
  try {
    await $fetch(`/api/admin/events/${eventId}/status`, {
      method: "PATCH",
      body: { status: "published" },
    });
    await refreshDetail();
  } catch (err: any) {
    alert(err?.data?.statusMessage || "Gagal mengaktifkan acara.");
  } finally {
    isUpdatingStatus.value = false;
  }
};

const statusLabelMap = {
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

const paymentBadgeMap = {
  paid: {
    label: "Lunas",
    classes: "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
  },
  pending: {
    label: "Menunggu Bayar",
    classes: "bg-amber-50 text-amber-800 ring-amber-600/20",
  },
  expired: {
    label: "Kedaluwarsa",
    classes: "bg-stone-100 text-stone-600 ring-stone-400/30",
  },
  failed: {
    label: "Gagal",
    classes: "bg-rose-50 text-rose-700 ring-rose-600/20",
  },
};

const escrowLabelMap = {
  none: "-",
  held: "Tertahan Rekber",
  released: "Dilepas ke EO",
  refunded: "Dana Dikembalikan (Refund)",
};

const formatRupiah = (val: number | string) => {
  const num = Number(val || 0);
  if (num === 0) return "Gratis";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
};

const formatCurrency = (val: number | string) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(val || 0));
};

const formatDateTime = (iso: string | null) => {
  if (!iso) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
};
</script>

<template>
  <div v-if="ev" class="space-y-6 pb-16">
    <!-- Top Navigation Bar -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <NuxtLink
        to="/admin/events"
        class="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900"
      >
        <ArrowLeft class="h-4 w-4" />
        Kembali ke Daftar Acara
      </NuxtLink>

      <NuxtLink
        :to="`/events/${ev.slug}`"
        target="_blank"
        class="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
      >
        Lihat Halaman Publik
        <ExternalLink class="h-3.5 w-3.5 text-stone-400" />
      </NuxtLink>
    </div>

    <!-- Top Banner & Event Header -->
    <div
      class="overflow-hidden rounded-2xl border border-stone-200/90 bg-white"
    >
      <div class="relative h-48 w-full bg-stone-100 sm:h-60">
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
          <ImageOff class="h-8 w-8" />
        </div>

        <span
          :class="[
            'absolute right-4 top-4 rounded-full px-3 py-1 text-xs font-bold tracking-wide shadow-xs backdrop-blur-xs ring-1',
            statusLabelMap[ev.status].classes,
          ]"
        >
          {{ statusLabelMap[ev.status].label }}
        </span>
      </div>

      <div
        class="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:px-6"
      >
        <div>
          <div class="flex flex-wrap items-center gap-2 text-xs text-stone-500">
            <span
              class="rounded-md bg-stone-100 px-2 py-0.5 font-semibold text-stone-700"
            >
              {{ ev.category }}
            </span>
            <span>•</span>
            <span
              class="inline-flex items-center gap-1 font-medium text-stone-700"
            >
              <User class="h-3.5 w-3.5 text-emerald-800" />
              {{ ev.organizerDisplay }}
            </span>
          </div>
          <h1
            class="mt-1.5 text-xl font-bold tracking-tight text-stone-900 sm:text-2xl"
          >
            {{ ev.title }}
          </h1>
        </div>

        <div
          class="flex shrink-0 items-center gap-4 rounded-xl border border-stone-200/80 bg-stone-50/70 px-4 py-2.5 text-xs"
        >
          <div>
            <p class="text-[11px] text-stone-500">Tiket Terjual</p>
            <p class="font-extrabold text-stone-900">
              {{ ev.summary.ticketsSold }} / {{ ev.summary.totalQuota }}
            </p>
          </div>
          <div class="h-7 w-px bg-stone-200" />
          <div>
            <p class="text-[11px] text-stone-500">Omzet Bersih</p>
            <p class="font-extrabold text-emerald-800">
              {{ formatCurrency(ev.summary.totalRevenue) }}
            </p>
          </div>
        </div>
      </div>

      <!-- 3 Tab Navigation Under Banner -->
      <div
        class="flex items-center gap-1 border-t border-stone-200/80 bg-stone-50/50 px-4 sm:px-6"
      >
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          :class="[
            'relative inline-flex items-center gap-2 border-b-2 px-4 py-3.5 text-xs font-bold transition-colors',
            activeTab === tab.key
              ? 'border-emerald-800 text-emerald-900'
              : 'border-transparent text-stone-500 hover:text-stone-800',
          ]"
          @click="switchTab(tab.key)"
        >
          <component :is="tab.icon" class="h-4 w-4" />
          <span>{{ tab.label }}</span>
        </button>
      </div>
    </div>

    <!-- Tab Content Area with Slide Transition -->
    <div class="overflow-x-hidden">
      <Transition :name="slideDirection" mode="out-in">
        <!-- TAB 1: DETAIL ACARA -->
        <div v-if="activeTab === 'detail'" key="detail" class="space-y-6">
          <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <!-- Kiri: Deskripsi & S&K -->
            <div class="space-y-6 lg:col-span-7">
              <div
                class="rounded-2xl border border-stone-200/90 bg-white p-6 space-y-4"
              >
                <div
                  class="flex items-center justify-between border-b border-stone-100 pb-3.5"
                >
                  <h2 class="text-sm font-bold text-stone-900">
                    Deskripsi Acara
                  </h2>
                  <span
                    class="inline-flex items-center gap-1.5 text-xs text-stone-500"
                  >
                    <Phone class="h-3.5 w-3.5 text-emerald-800" />
                    {{ ev.contactInfo }}
                  </span>
                </div>

                <div
                  class="prose prose-sm max-w-none text-stone-700 leading-relaxed"
                  v-html="ev.description"
                />
              </div>

              <div
                v-if="ev.termsAndConditions"
                class="rounded-2xl border border-stone-200/90 bg-white p-6 space-y-3"
              >
                <h2
                  class="border-b border-stone-100 pb-3 text-sm font-bold text-stone-900"
                >
                  Syarat & Ketentuan
                </h2>
                <div
                  class="prose prose-sm max-w-none text-stone-600"
                  v-html="ev.termsAndConditions"
                />
              </div>
            </div>

            <!-- Kanan: Jadwal & Alamat + Jenis Tiket -->
            <div class="space-y-6 lg:col-span-5">
              <!-- Card Jadwal & Alamat -->
              <div
                class="rounded-2xl border border-stone-200/90 bg-white p-5 space-y-4"
              >
                <h2
                  class="border-b border-stone-100 pb-3 text-sm font-bold text-stone-900"
                >
                  Jadwal & Lokasi
                </h2>

                <div class="space-y-3.5 text-xs">
                  <div class="flex items-start gap-3">
                    <div
                      class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800"
                    >
                      <Calendar class="h-4 w-4" />
                    </div>
                    <div>
                      <p class="font-bold text-stone-900">Waktu Pelaksanaan</p>
                      <p class="mt-0.5 text-stone-600">
                        Mulai: {{ formatDateTime(ev.startDatetime) }} WIB
                      </p>
                      <p class="text-stone-600">
                        Selesai: {{ formatDateTime(ev.endDatetime) }} WIB
                      </p>
                    </div>
                  </div>

                  <div class="flex items-start gap-3">
                    <div
                      class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800"
                    >
                      <MapPin class="h-4 w-4" />
                    </div>
                    <div class="min-w-0 flex-1">
                      <p class="font-bold text-stone-900">
                        {{
                          ev.locationType === "online"
                            ? "Online Event"
                            : ev.venueName || "Lokasi Offline"
                        }}
                      </p>
                      <p
                        v-if="ev.city || ev.address"
                        class="mt-0.5 text-stone-600"
                      >
                        {{ [ev.address, ev.city].filter(Boolean).join(", ") }}
                      </p>
                      <a
                        v-if="ev.mapsUrl"
                        :href="ev.mapsUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mt-1.5 inline-flex items-center gap-1 font-semibold text-emerald-800 hover:underline"
                      >
                        Buka Peta / Tautan
                        <ExternalLink class="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Jenis Tiket Dijual -->
              <div class="space-y-3">
                <div class="flex items-center justify-between px-1">
                  <h2 class="text-sm font-bold text-stone-900">
                    Jenis Tiket Dijual
                  </h2>
                  <span class="text-xs text-stone-500"
                    >{{ ev.tickets.length }} kategori</span
                  >
                </div>

                <div class="space-y-3.5">
                  <button
                    v-for="t in ev.tickets"
                    :key="t.id"
                    type="button"
                    class="group relative block w-full overflow-hidden rounded-t-2xl border-x border-t border-stone-200/90 bg-white text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:border-emerald-700/80 hover:shadow-md"
                    @click="goToTicketAttendees(t.id)"
                  >
                    <div class="p-4 pb-3.5">
                      <div class="flex items-start justify-between gap-2">
                        <div class="flex items-center gap-2">
                          <span
                            class="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800 transition-colors group-hover:bg-emerald-800 group-hover:text-white"
                          >
                            <Ticket class="h-4 w-4" />
                          </span>
                          <div>
                            <h3
                              class="text-sm font-bold text-stone-900 group-hover:text-emerald-900"
                            >
                              {{ t.name }}
                            </h3>
                            <p class="text-[11px] text-stone-500">
                              Terjual {{ t.sold }} / {{ t.quota }} tiket
                            </p>
                          </div>
                        </div>

                        <span class="text-sm font-extrabold text-emerald-800">
                          {{ formatRupiah(t.price) }}
                        </span>
                      </div>

                      <div
                        class="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-stone-100"
                      >
                        <div
                          class="h-full rounded-full bg-emerald-700 transition-all"
                          :style="{
                            width: `${Math.min(100, t.quota > 0 ? Math.round((t.sold / t.quota) * 100) : 0)}%`,
                          }"
                        />
                      </div>
                    </div>

                    <div class="relative flex items-center bg-white">
                      <div
                        class="-ml-2.5 h-4 w-4 shrink-0 rounded-full border border-stone-200 bg-stone-50"
                      />
                      <div
                        class="w-full border-t border-dashed border-stone-300"
                      />
                      <div
                        class="-mr-2.5 h-4 w-4 shrink-0 rounded-full border border-stone-200 bg-stone-50"
                      />
                    </div>

                    <div
                      class="flex items-center justify-between bg-emerald-900/[0.04] px-4 py-2 text-[11px] text-stone-600"
                    >
                      <span
                        >Sisa kuota:
                        <strong class="text-stone-900">{{
                          Math.max(0, t.quota - t.sold)
                        }}</strong></span
                      >
                      <span
                        class="inline-flex items-center gap-0.5 font-semibold text-emerald-800 group-hover:translate-x-0.5 transition-transform"
                      >
                        Lihat Peserta
                        <ChevronRight class="h-3.5 w-3.5" />
                      </span>
                    </div>

                    <div
                      class="w-full overflow-hidden leading-none bg-emerald-900/[0.04]"
                    >
                      <svg
                        viewBox="0 0 360 14"
                        preserveAspectRatio="none"
                        class="block h-3.5 w-full"
                      >
                        <path
                          d="M0,4 Q9,14 18,4 T36,4 T54,4 T72,4 T90,4 T108,4 T126,4 T144,4 T162,4 T180,4 T198,4 T216,4 T234,4 T252,4 T270,4 T288,4 T306,4 T324,4 T342,4 T360,4 L360,14 L0,14 Z"
                          class="fill-emerald-600/30"
                        />
                        <path
                          d="M0,6 Q9,15 18,6 T36,6 T54,6 T72,6 T90,6 T108,6 T126,6 T144,6 T162,6 T180,6 T198,6 T216,6 T234,6 T252,6 T270,6 T288,6 T306,6 T324,6 T342,6 T360,6 L360,14 L0,14 Z"
                          class="fill-emerald-800"
                        />
                      </svg>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Tombol Batalkan / Aktifkan Acara di Paling Bawah Halaman Detail -->
          <div
            class="flex flex-col items-start justify-between gap-3 rounded-2xl border border-stone-200/90 bg-white p-5 sm:flex-row sm:items-center"
          >
            <div>
              <p class="text-xs font-bold text-stone-900">
                Moderasi Tayang Acara
              </p>
              <p class="mt-0.5 text-xs text-stone-500">
                {{
                  ev.status !== "cancelled"
                    ? "Hentikan penjualan tiket dan tarik acara dari katalog publik jika ditemukan pelanggaran."
                    : "Acara ini sedang dibatalkan dan tidak tampil di halaman publik."
                }}
              </p>
            </div>

            <button
              v-if="ev.status !== 'cancelled'"
              type="button"
              :disabled="isUpdatingStatus"
              class="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-rose-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-50 transition-colors"
              @click="openCancelModal"
            >
              <Ban class="h-4 w-4" />
              Batalkan Acara
            </button>

            <button
              v-else
              type="button"
              :disabled="isUpdatingStatus"
              class="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-50 transition-colors"
              @click="reactivateEvent"
            >
              <Loader2 v-if="isUpdatingStatus" class="h-4 w-4 animate-spin" />
              <CheckCircle2 v-else class="h-4 w-4" />
              Aktifkan Kembali Acara
            </button>
          </div>
        </div>

        <!-- TAB 2: PESERTA ACARA -->
        <div
          v-else-if="activeTab === 'attendees'"
          key="attendees"
          class="space-y-5"
        >
          <div
            v-if="isLoadingAttendees"
            class="flex flex-col items-center justify-center rounded-2xl border border-stone-200/90 bg-white py-20 text-xs text-stone-500"
          >
            <Loader2 class="h-6 w-6 animate-spin text-emerald-800" />
            <p class="mt-2.5 font-medium">Memuat daftar peserta...</p>
          </div>

          <template v-else-if="attendeesData">
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div class="rounded-2xl border border-stone-200/90 bg-white p-4">
                <p class="text-xs text-stone-500">Total E-Ticket Terbit</p>
                <p class="mt-1 text-xl font-extrabold text-stone-900">
                  {{ attendeesData.summary.totalTickets }}
                </p>
              </div>
              <div class="rounded-2xl border border-stone-200/90 bg-white p-4">
                <p class="text-xs text-stone-500">Sudah Check-in</p>
                <p class="mt-1 text-xl font-extrabold text-emerald-800">
                  {{ attendeesData.summary.checkedInCount }}
                </p>
              </div>
              <div class="rounded-2xl border border-stone-200/90 bg-white p-4">
                <p class="text-xs text-stone-500">Belum Check-in</p>
                <p class="mt-1 text-xl font-extrabold text-amber-700">
                  {{ attendeesData.summary.validCount }}
                </p>
              </div>
            </div>

            <div
              class="grid grid-cols-1 gap-3 rounded-2xl border border-stone-200/90 bg-white p-4 sm:grid-cols-12"
            >
              <div class="sm:col-span-6">
                <label class="block text-[11px] font-semibold text-stone-500">
                  Cari Peserta / Tiket
                </label>
                <div class="relative mt-1.5">
                  <Search
                    class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
                  />
                  <input
                    v-model="attendeeSearch"
                    type="text"
                    placeholder="Cari kode tiket atau nama peserta..."
                    class="w-full rounded-xl border border-stone-200 bg-white py-2 pl-9 pr-3 text-xs text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none"
                  />
                </div>
              </div>

              <div class="sm:col-span-3">
                <label class="block text-[11px] font-semibold text-stone-500">
                  Jenis Tiket
                </label>
                <select
                  v-model="attendeeTicketFilter"
                  class="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-medium text-stone-900 focus:border-emerald-700 focus:outline-none"
                >
                  <option value="all">Semua Jenis Tiket</option>
                  <option v-for="t in ev.tickets" :key="t.id" :value="t.id">
                    {{ t.name }}
                  </option>
                </select>
              </div>

              <div class="sm:col-span-3">
                <label class="block text-[11px] font-semibold text-stone-500">
                  Status Kehadiran
                </label>
                <select
                  v-model="attendeeStatusFilter"
                  class="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-medium text-stone-900 focus:border-emerald-700 focus:outline-none"
                >
                  <option value="all">Semua Status Kehadiran</option>
                  <option value="valid">Belum Check-in</option>
                  <option value="used">Sudah Hadir</option>
                  <option value="cancelled">Dibatalkan</option>
                </select>
              </div>
            </div>

            <div
              class="overflow-hidden rounded-2xl border border-stone-200/90 bg-white"
            >
              <div class="overflow-x-auto">
                <table class="w-full text-left text-sm">
                  <thead
                    class="border-b border-stone-200 bg-stone-50/80 text-[11px] font-semibold uppercase tracking-wider text-stone-500"
                  >
                    <tr>
                      <th class="px-5 py-3.5">Kode Tiket</th>
                      <th class="px-5 py-3.5">Pemegang Tiket</th>
                      <th class="px-5 py-3.5">Kategori Tiket</th>
                      <th class="px-5 py-3.5">Kode Order</th>
                      <th class="px-5 py-3.5">Status Kehadiran</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-stone-100 text-xs">
                    <tr v-if="filteredAttendees.length === 0">
                      <td
                        colspan="5"
                        class="px-5 py-12 text-center text-stone-500"
                      >
                        Tidak ada peserta yang sesuai dengan pencarian atau
                        filter.
                      </td>
                    </tr>
                    <tr
                      v-for="att in filteredAttendees"
                      :key="att.id"
                      class="hover:bg-stone-50/70"
                    >
                      <td
                        class="px-5 py-3.5 font-mono font-bold text-stone-900"
                      >
                        <span class="inline-flex items-center gap-1.5">
                          <QrCode class="h-3.5 w-3.5 text-emerald-800" />
                          {{ att.ticketCode }}
                        </span>
                      </td>
                      <td class="px-5 py-3.5">
                        <p class="font-semibold text-stone-900">
                          {{ att.attendeeName }}
                        </p>
                        <p class="text-[11px] text-stone-500">
                          {{ att.customerEmail }}
                        </p>
                      </td>
                      <td class="px-5 py-3.5">
                        <span
                          class="rounded-md bg-stone-100 px-2 py-0.5 font-semibold text-stone-700"
                        >
                          {{ att.ticketTypeName }}
                        </span>
                      </td>
                      <td class="px-5 py-3.5 font-mono text-stone-600">
                        {{ att.orderCode }}
                      </td>
                      <td class="px-5 py-3.5">
                        <span
                          v-if="att.status === 'used'"
                          class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-600/20"
                        >
                          <CheckCircle2 class="h-3 w-3" />
                          Hadir • {{ formatDateTime(att.checkedInAt) }}
                        </span>
                        <span
                          v-else-if="att.status === 'valid'"
                          class="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-600/20"
                        >
                          <Clock class="h-3 w-3" />
                          Belum Check-in
                        </span>
                        <span
                          v-else
                          class="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-600/20"
                        >
                          Dibatalkan
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </template>
        </div>

        <!-- TAB 3: PENJUALAN TIKET -->
        <div v-else-if="activeTab === 'orders'" key="orders" class="space-y-5">
          <div
            v-if="isLoadingOrders"
            class="flex flex-col items-center justify-center rounded-2xl border border-stone-200/90 bg-white py-20 text-xs text-stone-500"
          >
            <Loader2 class="h-6 w-6 animate-spin text-emerald-800" />
            <p class="mt-2.5 font-medium">Memuat laporan penjualan tiket...</p>
          </div>

          <template v-else-if="ordersData">
            <!-- KPI Penjualan -->
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div class="rounded-2xl border border-stone-200/90 bg-white p-4">
                <p class="text-xs text-stone-500">Penjualan Bersih</p>
                <p class="mt-1 text-xl font-extrabold text-stone-900">
                  {{ formatCurrency(ordersData.summary.grossRevenue) }}
                </p>
              </div>
              <div class="rounded-2xl border border-stone-200/90 bg-white p-4">
                <p class="text-xs text-stone-500">Dana Tertahan Rekber</p>
                <p class="mt-1 text-xl font-extrabold text-amber-700">
                  {{ formatCurrency(ordersData.summary.heldAmount) }}
                </p>
              </div>
              <div class="rounded-2xl border border-stone-200/90 bg-white p-4">
                <p class="text-xs text-stone-500">Sudah Dilepas ke EO</p>
                <p class="mt-1 text-xl font-extrabold text-emerald-800">
                  {{ formatCurrency(ordersData.summary.releasedAmount) }}
                </p>
              </div>
              <div class="rounded-2xl border border-stone-200/90 bg-white p-4">
                <p class="text-xs text-stone-500">Total Dana Refund</p>
                <p class="mt-1 text-xl font-extrabold text-rose-700">
                  {{ formatCurrency(ordersData.summary.refundedAmount) }}
                </p>
              </div>
            </div>

            <!-- Filter & Search Transaksi -->
            <div
              class="flex flex-col gap-3 rounded-2xl border border-stone-200/90 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div
                class="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0"
              >
                <button
                  v-for="st in [
                    { label: 'Semua', val: 'all' },
                    { label: 'Lunas', val: 'paid' },
                    { label: 'Pending', val: 'pending' },
                    { label: 'Kedaluwarsa', val: 'expired' },
                    { label: 'Refund', val: 'refunded' },
                  ]"
                  :key="st.val"
                  type="button"
                  :class="[
                    'rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors',
                    orderStatusFilter === st.val
                      ? 'bg-stone-900 text-white'
                      : 'border border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100',
                  ]"
                  @click="orderStatusFilter = st.val as any"
                >
                  {{ st.label }}
                </button>
              </div>

              <div class="relative w-full sm:w-64">
                <Search
                  class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
                />
                <input
                  v-model="orderSearch"
                  type="text"
                  placeholder="Cari kode order atau pembeli..."
                  class="w-full rounded-xl border border-stone-200 bg-white py-2 pl-9 pr-3 text-xs text-stone-900 focus:border-emerald-700 focus:outline-none"
                />
              </div>
            </div>

            <!-- Tabel Transaksi -->
            <div
              class="overflow-hidden rounded-2xl border border-stone-200/90 bg-white"
            >
              <div class="overflow-x-auto">
                <table class="w-full text-left text-sm">
                  <thead
                    class="border-b border-stone-200 bg-stone-50/80 text-[11px] font-semibold uppercase tracking-wider text-stone-500"
                  >
                    <tr>
                      <th class="px-5 py-3.5">Kode Transaksi</th>
                      <th class="px-5 py-3.5">Pembeli</th>
                      <th class="px-5 py-3.5">Rincian Tiket</th>
                      <th class="px-5 py-3.5">Total Bayar</th>
                      <th class="px-5 py-3.5">Status & Rekber</th>
                      <th class="px-5 py-3.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-stone-100 text-xs">
                    <tr v-if="filteredOrders.length === 0">
                      <td
                        colspan="6"
                        class="px-5 py-12 text-center text-stone-500"
                      >
                        Belum ada transaksi tiket untuk acara ini.
                      </td>
                    </tr>
                    <tr
                      v-for="ord in filteredOrders"
                      :key="ord.id"
                      class="hover:bg-stone-50/70"
                    >
                      <td class="px-5 py-3.5 align-top">
                        <p class="font-mono font-bold text-stone-900">
                          {{ ord.orderCode }}
                        </p>
                        <p class="mt-0.5 text-[11px] text-stone-400">
                          {{ formatDateTime(ord.paidAt || ord.createdAt) }}
                        </p>
                      </td>
                      <td class="px-5 py-3.5 align-top">
                        <p class="font-semibold text-stone-900">
                          {{ ord.customerName }}
                        </p>
                        <p class="text-[11px] text-stone-500">
                          {{ ord.customerEmail }}
                        </p>
                      </td>
                      <td class="px-5 py-3.5 align-top space-y-1">
                        <div
                          v-for="item in ord.items"
                          :key="item.id"
                          class="text-stone-700"
                        >
                          <span class="font-semibold"
                            >{{ item.quantity }}x</span
                          >
                          {{ item.ticketName }}
                        </div>
                      </td>
                      <td
                        class="px-5 py-3.5 align-top font-extrabold text-stone-900"
                      >
                        {{ formatCurrency(ord.totalAmount) }}
                      </td>
                      <td class="px-5 py-3.5 align-top space-y-1">
                        <span
                          v-if="ord.escrowStatus === 'refunded'"
                          class="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-600/20"
                        >
                          Refunded
                        </span>
                        <span
                          v-else
                          :class="[
                            'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1',
                            paymentBadgeMap[ord.paymentStatus].classes,
                          ]"
                        >
                          {{ paymentBadgeMap[ord.paymentStatus].label }}
                        </span>
                        <p
                          v-if="
                            ord.paymentStatus === 'paid' &&
                            ord.escrowStatus !== 'none'
                          "
                          class="flex items-center gap-1 text-[11px] font-medium text-stone-500"
                        >
                          <ShieldCheck class="h-3 w-3 text-emerald-700" />
                          {{ escrowLabelMap[ord.escrowStatus] }}
                        </p>
                      </td>
                      <td class="px-5 py-3.5 text-right align-top">
                        <button
                          v-if="
                            ord.paymentStatus === 'paid' &&
                            ord.escrowStatus === 'held'
                          "
                          type="button"
                          :disabled="refundingOrderId === ord.id"
                          class="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 transition-colors"
                          @click="refundSingleOrder(ord)"
                        >
                          <Loader2
                            v-if="refundingOrderId === ord.id"
                            class="h-3 w-3 animate-spin"
                          />
                          <RotateCcw v-else class="h-3 w-3" />
                          Refund
                        </button>
                        <span v-else class="text-[11px] text-stone-400">—</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </template>
        </div>
      </Transition>
    </div>

    <!-- Modal Konfirmasi Batalkan Acara + Refund Massal -->
    <Teleport to="body">
      <div
        v-if="isCancelModalOpen"
        class="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-xs"
        @click.self="isCancelModalOpen = false"
      >
        <div
          class="w-full max-w-md overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xl"
        >
          <div
            class="flex items-center justify-between border-b border-stone-100 px-5 py-4"
          >
            <h2 class="text-sm font-bold text-stone-900">Batalkan Acara</h2>
            <button
              type="button"
              class="rounded-lg p-1 text-stone-400 hover:bg-stone-100"
              @click="isCancelModalOpen = false"
            >
              <X class="h-4 w-4" />
            </button>
          </div>

          <div class="space-y-4 p-5 text-xs">
            <p class="leading-relaxed text-stone-600">
              Acara <strong>{{ ev.title }}</strong> akan ditarik dari katalog
              publik dan penjualan tiket baru langsung ditutup.
            </p>

            <div
              v-if="ev.summary.heldEscrow > 0"
              class="space-y-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-amber-950"
            >
              <div class="flex items-start gap-2">
                <AlertTriangle class="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div>
                  <p class="font-bold">
                    Terdapat Dana Rekber Tertahan
                    {{ formatCurrency(ev.summary.heldEscrow) }}
                  </p>
                  <p class="mt-0.5 text-[11px] text-amber-800">
                    Dana tiket pembeli masih berada di rekening bersama Hivent.
                  </p>
                </div>
              </div>

              <label
                class="flex cursor-pointer items-start gap-2.5 rounded-lg bg-white/80 p-2.5"
              >
                <input
                  v-model="refundHeldOnCancel"
                  type="checkbox"
                  class="mt-0.5 h-4 w-4 rounded border-stone-300 text-emerald-800 focus:ring-emerald-700"
                />
                <span class="text-[11px] font-semibold text-stone-800">
                  Sekaligus tandai seluruh dana rekber tertahan sebagai Refund &
                  batalkan e-ticket pembeli
                </span>
              </label>
            </div>

            <div class="flex justify-end gap-2 pt-2">
              <button
                type="button"
                class="rounded-xl border border-stone-200 px-4 py-2 font-semibold text-stone-600 hover:bg-stone-50"
                @click="isCancelModalOpen = false"
              >
                Batal
              </button>
              <button
                type="button"
                :disabled="isUpdatingStatus"
                class="inline-flex items-center gap-1.5 rounded-xl bg-rose-700 px-4 py-2 font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
                @click="confirmCancelEvent"
              >
                <Loader2 v-if="isUpdatingStatus" class="h-4 w-4 animate-spin" />
                Konfirmasi Batalkan
              </button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.slide-left-enter-active,
.slide-left-leave-active,
.slide-right-enter-active,
.slide-right-leave-active {
  transition: all 0.22s cubic-bezier(0.16, 1, 0.3, 1);
}

.slide-left-enter-from {
  opacity: 0;
  transform: translateX(18px);
}
.slide-left-leave-to {
  opacity: 0;
  transform: translateX(-18px);
}

.slide-right-enter-from {
  opacity: 0;
  transform: translateX(-18px);
}
.slide-right-leave-to {
  opacity: 0;
  transform: translateX(18px);
}
</style>
