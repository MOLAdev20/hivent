<script setup lang="ts">
import {
  Wallet,
  ShieldCheck,
  ArrowUpRight,
  Landmark,
  AlertTriangle,
  CheckCircle2,
  Clock,
  XCircle,
  Loader2,
  X,
  Calendar,
} from "@lucide/vue";

definePageMeta({
  layout: "organizer",
  middleware: "organizer",
});

interface FinanceResponse {
  bankAccount: {
    bankName: string;
    accountNumber: string;
    accountHolderName: string;
  } | null;
  summary: {
    availableBalance: number;
    escrowHeldAmount: number;
    totalReleasedAmount: number;
    approvedWithdrawnAmount: number;
    pendingWithdrawalAmount: number;
  };
  eventBreakdown: Array<{
    id: number;
    title: string;
    endDatetime: string;
    status: string;
    heldAmount: number;
    releasedAmount: number;
    totalPaidOrders: number;
  }>;
  withdrawals: Array<{
    id: number;
    withdrawalCode: string;
    amount: string;
    bankName: string;
    accountNumber: string;
    accountHolderName: string;
    status: "pending" | "approved" | "rejected";
    adminNote: string | null;
    transferProofUrl: string | null;
    processedAt: string | null;
    createdAt: string;
  }>;
}

const headers = useRequestHeaders(["cookie"]);
const { data, refresh } = await useFetch<FinanceResponse>(
  "/api/organizer/finance",
  {
    headers,
  },
);

const isWithdrawModalOpen = ref(false);
const withdrawAmount = ref<number>(0);
const isSubmittingWithdraw = ref(false);
const withdrawError = ref("");

const openWithdrawModal = () => {
  withdrawError.value = "";
  withdrawAmount.value = data.value?.summary.availableBalance || 0;
  isWithdrawModalOpen.value = true;
};

const submitWithdraw = async () => {
  withdrawError.value = "";
  isSubmittingWithdraw.value = true;

  try {
    await $fetch("/api/organizer/withdrawals", {
      method: "POST",
      body: { amount: withdrawAmount.value },
    });
    isWithdrawModalOpen.value = false;
    await refresh();
  } catch (err: any) {
    withdrawError.value =
      err?.data?.statusMessage || "Gagal mengajukan pencairan dana.";
  } finally {
    isSubmittingWithdraw.value = false;
  }
};

const statusMap = {
  pending: {
    label: "Diproses Admin",
    classes: "bg-amber-50 text-amber-800 ring-amber-600/20",
    icon: Clock,
  },
  approved: {
    label: "Ditransfer",
    classes: "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
    icon: CheckCircle2,
  },
  rejected: {
    label: "Ditolak",
    classes: "bg-rose-50 text-rose-700 ring-rose-600/20",
    icon: XCircle,
  },
};

const formatRupiah = (val: number | string) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(val || 0));
};

const formatDate = (iso: string | null) => {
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
  <div class="space-y-6 pb-16">
    <!-- Header -->
    <div
      class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <h1 class="text-2xl font-bold tracking-tight text-stone-900">
          Saldo & Pencairan
        </h1>
        <p class="mt-1 text-sm text-stone-500">
          Pantau dana rekber dari penjualan tiket dan ajukan penarikan ke
          rekening bank EO.
        </p>
      </div>

      <button
        type="button"
        :disabled="
          !data?.bankAccount || (data?.summary.availableBalance ?? 0) < 50000
        "
        class="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
        @click="openWithdrawModal"
      >
        <ArrowUpRight class="h-4 w-4" />
        Tarik Dana Sekarang
      </button>
    </div>

    <!-- Warning if Bank Account is Not Set -->
    <div
      v-if="!data?.bankAccount"
      class="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div class="flex items-start gap-3">
        <AlertTriangle class="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div>
          <p class="text-xs font-bold text-amber-950">
            Rekening Bank Belum Diatur
          </p>
          <p class="mt-0.5 text-xs text-amber-800">
            Kamu perlu mengisi rekening bank pencairan terlebih dahulu sebelum
            dapat mengajukan penarikan dana.
          </p>
        </div>
      </div>
      <NuxtLink
        to="/organizer/settings"
        class="inline-flex shrink-0 items-center justify-center rounded-xl bg-amber-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-950 transition-colors"
      >
        Atur Rekening Bank
      </NuxtLink>
    </div>

    <!-- KPI Cards -->
    <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
      <!-- Saldo Siap Tarik -->
      <div
        class="rounded-2xl border border-emerald-200/80 bg-emerald-950 p-5 text-white"
      >
        <div
          class="flex items-center justify-between text-xs font-medium text-emerald-200"
        >
          <span>Saldo Siap Tarik</span>
          <Wallet class="h-4 w-4 text-emerald-300" />
        </div>
        <p class="mt-2.5 text-2xl font-extrabold tracking-tight">
          {{ formatRupiah(data?.summary.availableBalance ?? 0) }}
        </p>
        <p class="mt-1.5 text-[11px] text-emerald-200/80">
          Minimal penarikan Rp 50.000
        </p>
      </div>

      <!-- Dana Rekber Tertahan -->
      <div class="rounded-2xl border border-stone-200/90 bg-white p-5">
        <div
          class="flex items-center justify-between text-xs font-medium text-stone-500"
        >
          <span>Dana Tertahan Rekber</span>
          <ShieldCheck class="h-4 w-4 text-amber-600" />
        </div>
        <p class="mt-2.5 text-2xl font-bold text-amber-700">
          {{ formatRupiah(data?.summary.escrowHeldAmount ?? 0) }}
        </p>
        <p class="mt-1.5 text-[11px] text-stone-500">
          Dilepas setelah acara selesai diselenggarakan
        </p>
      </div>

      <!-- Rekening Tujuan Aktif -->
      <div class="rounded-2xl border border-stone-200/90 bg-white p-5">
        <div
          class="flex items-center justify-between text-xs font-medium text-stone-500"
        >
          <span>Rekening Tujuan</span>
          <Landmark class="h-4 w-4 text-emerald-800" />
        </div>
        <template v-if="data?.bankAccount">
          <p class="mt-2 text-base font-bold text-stone-900">
            {{ data.bankAccount.bankName }} •
            <span class="font-mono">{{ data.bankAccount.accountNumber }}</span>
          </p>
          <p class="mt-0.5 text-xs text-stone-500">
            a.n. {{ data.bankAccount.accountHolderName }}
          </p>
          <NuxtLink
            to="/organizer/settings"
            class="mt-2 inline-block text-[11px] font-semibold text-emerald-800 hover:underline"
          >
            Ubah rekening &rarr;
          </NuxtLink>
        </template>
        <template v-else>
          <p class="mt-2.5 text-sm font-semibold text-stone-400">
            Belum terdaftar
          </p>
          <NuxtLink
            to="/organizer/settings"
            class="mt-2 inline-block text-xs font-semibold text-emerald-800 hover:underline"
          >
            Tambah rekening sekarang &rarr;
          </NuxtLink>
        </template>
      </div>
    </div>

    <!-- Rincian Dana per Acara -->
    <section
      class="overflow-hidden rounded-2xl border border-stone-200/90 bg-white"
    >
      <div class="border-b border-stone-100 px-5 py-4">
        <h2 class="text-sm font-bold text-stone-900">
          Rincian Dana Rekber per Acara
        </h2>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead
            class="border-b border-stone-200 bg-stone-50/80 text-[11px] font-semibold uppercase tracking-wider text-stone-500"
          >
            <tr>
              <th class="px-5 py-3">Nama Acara</th>
              <th class="px-5 py-3">Jadwal Selesai</th>
              <th class="px-5 py-3">Tertahan Rekber</th>
              <th class="px-5 py-3">Sudah Dilepas</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-stone-100 text-xs">
            <tr v-if="(data?.eventBreakdown.length ?? 0) === 0">
              <td colspan="4" class="px-5 py-8 text-center text-stone-500">
                Belum ada data penjualan acara.
              </td>
            </tr>
            <tr v-for="ev in data?.eventBreakdown ?? []" :key="ev.id">
              <td class="px-5 py-3.5 font-semibold text-stone-900">
                {{ ev.title }}
              </td>
              <td class="px-5 py-3.5 text-stone-500">
                <span class="inline-flex items-center gap-1.5">
                  <Calendar class="h-3.5 w-3.5 text-stone-400" />
                  {{ formatDate(ev.endDatetime) }}
                </span>
              </td>
              <td class="px-5 py-3.5 font-semibold text-amber-700">
                {{ formatRupiah(ev.heldAmount) }}
              </td>
              <td class="px-5 py-3.5 font-semibold text-emerald-800">
                {{ formatRupiah(ev.releasedAmount) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Riwayat Pengajuan Penarikan Dana -->
    <section
      class="overflow-hidden rounded-2xl border border-stone-200/90 bg-white"
    >
      <div class="border-b border-stone-100 px-5 py-4">
        <h2 class="text-sm font-bold text-stone-900">
          Riwayat Penarikan Dana (Withdraw)
        </h2>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead
            class="border-b border-stone-200 bg-stone-50/80 text-[11px] font-semibold uppercase tracking-wider text-stone-500"
          >
            <tr>
              <th class="px-5 py-3">Kode Pengajuan</th>
              <th class="px-5 py-3">Rekening Tujuan</th>
              <th class="px-5 py-3">Nominal</th>
              <th class="px-5 py-3">Status</th>
              <th class="px-5 py-3">Catatan Admin</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-stone-100 text-xs">
            <tr v-if="(data?.withdrawals.length ?? 0) === 0">
              <td colspan="5" class="px-5 py-10 text-center text-stone-500">
                Belum ada riwayat penarikan dana.
              </td>
            </tr>
            <tr v-for="wd in data?.withdrawals ?? []" :key="wd.id">
              <td class="px-5 py-3.5">
                <p class="font-mono font-bold text-stone-900">
                  {{ wd.withdrawalCode }}
                </p>
                <p class="mt-0.5 text-[11px] text-stone-400">
                  {{ formatDate(wd.createdAt) }}
                </p>
              </td>
              <td class="px-5 py-3.5">
                <p class="font-semibold text-stone-800">
                  {{ wd.bankName }} — {{ wd.accountNumber }}
                </p>
                <p class="text-[11px] text-stone-500">
                  a.n. {{ wd.accountHolderName }}
                </p>
              </td>
              <td class="px-5 py-3.5 font-bold text-stone-900">
                {{ formatRupiah(wd.amount) }}
              </td>
              <td class="px-5 py-3.5">
                <span
                  :class="[
                    'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1',
                    statusMap[wd.status].classes,
                  ]"
                >
                  <component :is="statusMap[wd.status].icon" class="h-3 w-3" />
                  {{ statusMap[wd.status].label }}
                </span>
              </td>
              <td class="px-5 py-3.5 text-stone-500 space-y-1.5">
                <p>{{ wd.adminNote || "—" }}</p>
                <a
                  v-if="wd.transferProofUrl"
                  :href="wd.transferProofUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors"
                >
                  <ExternalLink class="h-3 w-3" />
                  Bukti Transfer
                </a>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Modal Pengajuan Withdraw -->
    <Teleport to="body">
      <div
        v-if="isWithdrawModalOpen"
        class="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-xs"
        @click.self="isWithdrawModalOpen = false"
      >
        <div
          class="w-full max-w-md overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xl"
        >
          <div
            class="flex items-center justify-between border-b border-stone-100 px-6 py-4"
          >
            <h2 class="text-base font-bold text-stone-900">
              Ajukan Penarikan Dana
            </h2>
            <button
              type="button"
              class="rounded-lg p-1 text-stone-400 hover:bg-stone-100"
              @click="isWithdrawModalOpen = false"
            >
              <X class="h-5 w-5" />
            </button>
          </div>

          <form class="space-y-4 p-6 text-xs" @submit.prevent="submitWithdraw">
            <div class="rounded-xl bg-stone-50 p-3.5">
              <p class="text-stone-500">Saldo Siap Tarik</p>
              <p class="mt-0.5 text-lg font-extrabold text-emerald-800">
                {{ formatRupiah(data?.summary.availableBalance ?? 0) }}
              </p>
              <p
                v-if="data?.bankAccount"
                class="mt-2 border-t border-stone-200/80 pt-2 text-stone-600"
              >
                Tujuan: <strong>{{ data.bankAccount.bankName }}</strong> ({{
                  data.bankAccount.accountNumber
                }}) a.n. {{ data.bankAccount.accountHolderName }}
              </p>
            </div>

            <div>
              <label class="block font-semibold text-stone-700"
                >Nominal Penarikan (Rp)</label
              >
              <input
                v-model.number="withdrawAmount"
                type="number"
                min="50000"
                :max="data?.summary.availableBalance ?? 0"
                step="1000"
                required
                class="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm font-bold text-stone-900 focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div
              v-if="withdrawError"
              class="rounded-xl bg-rose-50 px-3.5 py-2.5 font-medium text-rose-700"
            >
              {{ withdrawError }}
            </div>

            <div class="flex justify-end gap-2 pt-2">
              <button
                type="button"
                class="rounded-xl border border-stone-200 px-4 py-2 font-semibold text-stone-600 hover:bg-stone-50"
                @click="isWithdrawModalOpen = false"
              >
                Batal
              </button>
              <button
                type="submit"
                :disabled="isSubmittingWithdraw"
                class="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"
              >
                <Loader2
                  v-if="isSubmittingWithdraw"
                  class="h-4 w-4 animate-spin"
                />
                Kirim Pengajuan
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>
