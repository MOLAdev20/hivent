<script setup lang="ts">
import {
  ArrowLeft,
  ShieldCheck,
  Ticket,
  User,
  Mail,
  Phone,
  Lock,
  Loader2,
  AlertCircle,
} from "@lucide/vue";

definePageMeta({
  layout: "attendee",
  middleware: "attendee",
});

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        callbacks?: {
          onSuccess?: (result: unknown) => void;
          onPending?: (result: unknown) => void;
          onError?: (result: unknown) => void;
          onClose?: () => void;
        },
      ) => void;
    };
  }
}

const route = useRoute();
const slug = route.params.slug as string;

const [{ data: authData }, { data: eventData }] = await Promise.all([
  useFetch<{
    user: {
      id: number;
      name: string;
      email: string;
      phone: string | null;
    } | null;
  }>("/api/auth/me"),
  useFetch<{
    id: number;
    title: string;
    slug: string;
    startDatetime: string;
    tickets: Array<{ id: number; name: string; price: string }>;
  }>(`/api/events/${slug}`),
]);

// Parse query ?items=1:2,3:1 menjadi array item
const parsedItems = computed(() => {
  const raw = typeof route.query.items === "string" ? route.query.items : "";
  if (!raw || !eventData.value) return [];

  return raw
    .split(",")
    .map((pair) => {
      const [idStr, qtyStr] = pair.split(":");
      const ticketTypeId = Number(idStr);
      const quantity = Number(qtyStr);
      const ticket = eventData.value?.tickets.find(
        (t) => t.id === ticketTypeId,
      );
      if (!ticket || !quantity || quantity <= 0) return null;

      const unitPrice = Number(ticket.price || 0);
      return {
        ticketTypeId,
        name: ticket.name,
        quantity,
        unitPrice,
        subtotal: unitPrice * quantity,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
});

const totalAmount = computed(() => {
  return parsedItems.value.reduce((sum, item) => sum + item.subtotal, 0);
});

const customerName = ref(authData.value?.user?.name || "");
const customerEmail = ref(authData.value?.user?.email || "");
const customerPhone = ref(authData.value?.user?.phone || "");

const isSubmitting = ref(false);
const errorMessage = ref("");

const formatRupiah = (amount: number) => {
  if (amount <= 0) return "Gratis";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
};

const submitCheckout = async () => {
  if (!eventData.value || parsedItems.value.length === 0) return;

  isSubmitting.value = true;
  errorMessage.value = "";

  try {
    const res = await $fetch<{
      isFree: boolean;
      orderCode: string;
      snapToken: string | null;
    }>("/api/checkout", {
      method: "POST",
      body: {
        eventId: eventData.value.id,
        customerName: customerName.value,
        customerEmail: customerEmail.value,
        customerPhone: customerPhone.value,
        items: parsedItems.value.map((i) => ({
          ticketTypeId: i.ticketTypeId,
          quantity: i.quantity,
        })),
      },
    });

    // Jika tiket gratis -> langsung masuk ke halaman Tiketku
    if (res.isFree) {
      await navigateTo("/my-tickets");
      return;
    }

    // Munculkan Midtrans Snap Popup
    // Munculkan Midtrans Snap Popup
    if (res.snapToken && window.snap) {
      window.snap.pay(res.snapToken, {
        onSuccess: async () => {
          // Langsung sinkronkan & terbitkan tiket sebelum masuk ke Tiketku
          await $fetch(`/api/orders/${res.orderCode}/sync`, {
            method: "POST",
          }).catch(() => null);
          await navigateTo("/my-tickets");
        },
        onPending: async () => {
          await navigateTo("/transactions");
        },
        onError: () => {
          errorMessage.value =
            "Pembayaran gagal diproses. Silakan coba kembali.";
        },
        onClose: async () => {
          // Jika user sudah bayar lalu menutup popup, cek otomatis dulu
          const syncRes = await $fetch<{ status: string }>(
            `/api/orders/${res.orderCode}/sync`,
            {
              method: "POST",
            },
          ).catch(() => ({ status: "pending" }));

          if (syncRes.status === "paid") {
            await navigateTo("/my-tickets");
          } else {
            await navigateTo("/transactions");
          }
        },
      });
    } else {
      errorMessage.value =
        "Layanan pembayaran Midtrans belum siap. Pastikan Client Key sudah terpasang.";
    }
  } catch (err: any) {
    errorMessage.value =
      err?.data?.statusMessage ||
      err?.data?.message ||
      "Gagal membuat pesanan.";
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <div class="space-y-4 p-4">
    <!-- Top Back Navigation -->
    <div class="flex items-center gap-2.5">
      <NuxtLink
        :to="`/events/${slug}`"
        class="flex h-8 w-8 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
      >
        <ArrowLeft class="h-4 w-4" />
      </NuxtLink>
      <div>
        <h1 class="text-base font-bold text-stone-900">Konfirmasi Pemesanan</h1>
        <p class="text-[11px] text-stone-500">
          Lengkapi data pemegang e-ticket
        </p>
      </div>
    </div>

    <!-- Empty Items Guard -->
    <div
      v-if="parsedItems.length === 0"
      class="rounded-2xl border border-stone-200 bg-white p-6 text-center"
    >
      <p class="text-xs text-stone-600">Belum ada tiket yang dipilih.</p>
      <NuxtLink
        :to="`/events/${slug}`"
        class="mt-4 inline-block rounded-xl bg-emerald-800 px-4 py-2 text-xs font-semibold text-white"
      >
        Pilih Tiket Kembali
      </NuxtLink>
    </div>

    <template v-else>
      <!-- Error Alert -->
      <div
        v-if="errorMessage"
        class="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
      >
        <AlertCircle class="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
        <p>{{ errorMessage }}</p>
      </div>

      <!-- Event & Ticket Summary Card -->
      <div
        class="rounded-2xl border border-stone-200/90 bg-white p-4 space-y-3"
      >
        <div class="flex items-start gap-2.5 border-b border-stone-100 pb-3">
          <Ticket class="mt-0.5 h-4 w-4 shrink-0 text-emerald-800" />
          <div>
            <p class="text-[11px] font-medium text-stone-400">Acara Pilihan</p>
            <h2 class="text-sm font-bold text-stone-900">
              {{ eventData?.title }}
            </h2>
          </div>
        </div>

        <div class="space-y-2 text-xs">
          <div
            v-for="item in parsedItems"
            :key="item.ticketTypeId"
            class="flex items-center justify-between"
          >
            <span class="text-stone-600">
              {{ item.name }}
              <strong class="text-stone-900">×{{ item.quantity }}</strong>
            </span>
            <span class="font-semibold text-stone-900">
              {{ formatRupiah(item.subtotal) }}
            </span>
          </div>
        </div>

        <div
          class="flex items-center justify-between border-t border-stone-100 pt-3"
        >
          <span class="text-xs font-semibold text-stone-700"
            >Total Pembayaran</span
          >
          <span class="text-base font-extrabold text-emerald-800">
            {{ formatRupiah(totalAmount) }}
          </span>
        </div>
      </div>

      <!-- Attendee Contact Form -->
      <form class="space-y-4" @submit.prevent="submitCheckout">
        <div
          class="rounded-2xl border border-stone-200/90 bg-white p-4 space-y-3.5"
        >
          <h3 class="text-xs font-bold uppercase tracking-wider text-stone-500">
            Data Pemesan E-Ticket
          </h3>

          <div class="space-y-1">
            <label class="text-xs font-semibold text-stone-700"
              >Nama Lengkap</label
            >
            <div class="relative">
              <User
                class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
              />
              <input
                v-model="customerName"
                type="text"
                required
                placeholder="Nama sesuai kartu identitas"
                class="w-full rounded-xl border border-stone-200 py-2.5 pl-9 pr-3 text-xs text-stone-900 focus:border-emerald-700 focus:outline-none"
              />
            </div>
          </div>

          <div class="space-y-1">
            <label class="text-xs font-semibold text-stone-700"
              >Email Penerima E-Ticket</label
            >
            <div class="relative">
              <Mail
                class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
              />
              <input
                v-model="customerEmail"
                type="email"
                required
                placeholder="nama@email.com"
                class="w-full rounded-xl border border-stone-200 py-2.5 pl-9 pr-3 text-xs text-stone-900 focus:border-emerald-700 focus:outline-none"
              />
            </div>
          </div>

          <div class="space-y-1">
            <label class="text-xs font-semibold text-stone-700"
              >No. WhatsApp Aktif</label
            >
            <div class="relative">
              <Phone
                class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
              />
              <input
                v-model="customerPhone"
                type="tel"
                required
                placeholder="0812xxxxxxxx"
                class="w-full rounded-xl border border-stone-200 py-2.5 pl-9 pr-3 text-xs text-stone-900 focus:border-emerald-700 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <!-- Escrow Protection Box -->
        <div
          class="flex items-start gap-2.5 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-3.5 text-[11px] leading-relaxed text-emerald-900"
        >
          <ShieldCheck class="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          <p>
            <strong>Jaminan Rekening Bersama:</strong> Dana pembayaranmu ditahan
            aman oleh Hivent dan baru diteruskan ke penyelenggara setelah acara
            berlangsung.
          </p>
        </div>

        <!-- Pay Button -->
        <button
          type="submit"
          :disabled="isSubmitting"
          class="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-800 py-3.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-900 disabled:opacity-50 transition-colors"
        >
          <Loader2 v-if="isSubmitting" class="h-4 w-4 animate-spin" />
          <Lock v-else class="h-4 w-4" />
          {{
            isSubmitting
              ? "Menyiapkan Pembayaran..."
              : totalAmount > 0
                ? `Bayar Sekarang • ${formatRupiah(totalAmount)}`
                : "Ambil Tiket Gratis"
          }}
        </button>
      </form>
    </template>
  </div>
</template>
