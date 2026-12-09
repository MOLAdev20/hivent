<script setup lang="ts">
import {
  Clock,
  CheckCircle2,
  XCircle,
  Wallet,
  Search,
  Loader2,
  X,
  ArrowUpRight,
  Landmark,
  Upload,
  FileText,
  ExternalLink,
} from "@lucide/vue";

definePageMeta({
  layout: "admin",
  middleware: "admin",
});

type WithdrawalStatus = "pending" | "approved" | "rejected";

interface WithdrawalItem {
  id: number;
  withdrawalCode: string;
  organizerDisplay: string;
  organizerEmail: string;
  amount: string;
  bankName: string;
  accountNumber: string;
  accountHolderName: string;
  status: WithdrawalStatus;
  adminNote: string | null;
  transferProofUrl: string | null;
  processedAt: string | null;
  createdAt: string;
}

interface AdminOverviewResponse {
  summary: {
    totalGmv: number;
    totalEscrowHeld: number;
    totalEscrowReleased: number;
    pendingWithdrawalsCount: number;
    totalPendingWithdrawalAmount: number;
  };
  withdrawals: WithdrawalItem[];
}

const headers = useRequestHeaders(["cookie"]);
const { data, refresh } = await useFetch<AdminOverviewResponse>(
  "/api/admin/overview",
  {
    headers,
  },
);

const selectedStatus = ref<"all" | WithdrawalStatus>("all");
const searchQuery = ref("");

// State modal approval / reject withdraw
const selectedWithdrawal = ref<WithdrawalItem | null>(null);
const actionType = ref<"approved" | "rejected">("approved");
const adminNote = ref("");
const proofFile = ref<File | null>(null);
const proofPreviewUrl = ref<string | null>(null);
const modalError = ref("");
const isProcessingWd = ref(false);

const statusTabs: Array<{ label: string; value: "all" | WithdrawalStatus }> = [
  { label: "Semua", value: "all" },
  { label: "Menunggu Transfer", value: "pending" },
  { label: "Selesai Ditransfer", value: "approved" },
  { label: "Ditolak", value: "rejected" },
];

const filteredWithdrawals = computed(() => {
  const list = data.value?.withdrawals ?? [];
  return list.filter((wd) => {
    const matchStatus =
      selectedStatus.value === "all" || wd.status === selectedStatus.value;
    const kw = searchQuery.value.toLowerCase().trim();
    const matchSearch =
      !kw ||
      wd.withdrawalCode.toLowerCase().includes(kw) ||
      wd.organizerDisplay.toLowerCase().includes(kw) ||
      wd.bankName.toLowerCase().includes(kw) ||
      wd.accountNumber.toLowerCase().includes(kw) ||
      wd.accountHolderName.toLowerCase().includes(kw);

    return matchStatus && matchSearch;
  });
});

const approvedTotalAmount = computed(() => {
  return (data.value?.withdrawals ?? [])
    .filter((w) => w.status === "approved")
    .reduce((sum, w) => sum + Number(w.amount || 0), 0);
});

const approvedCount = computed(() => {
  return (data.value?.withdrawals ?? []).filter((w) => w.status === "approved")
    .length;
});

const resetProofAttachment = () => {
  if (proofPreviewUrl.value) {
    URL.revokeObjectURL(proofPreviewUrl.value);
  }
  proofFile.value = null;
  proofPreviewUrl.value = null;
};

const openWdModal = (wd: WithdrawalItem, type: "approved" | "rejected") => {
  resetProofAttachment();
  modalError.value = "";
  selectedWithdrawal.value = wd;
  actionType.value = type;
  adminNote.value =
    type === "approved" ? "Dana telah ditransfer ke rekening tujuan EO." : "";
};

const closeWdModal = () => {
  resetProofAttachment();
  selectedWithdrawal.value = null;
};

const handleFileChange = (e: Event) => {
  modalError.value = "";
  const target = e.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;

  if (file.size > 3 * 1024 * 1024) {
    modalError.value = "Ukuran file maksimal 3MB.";
    target.value = "";
    return;
  }

  resetProofAttachment();
  proofFile.value = file;

  if (file.type.startsWith("image/")) {
    proofPreviewUrl.value = URL.createObjectURL(file);
  }
};

const confirmWithdrawalAction = async () => {
  if (!selectedWithdrawal.value) return;
  modalError.value = "";

  if (actionType.value === "approved" && !proofFile.value) {
    modalError.value =
      "Silakan lampirkan foto struk atau PDF bukti transfer terlebih dahulu.";
    return;
  }

  isProcessingWd.value = true;

  try {
    const formData = new FormData();
    formData.append("status", actionType.value);
    formData.append("adminNote", adminNote.value);
    if (proofFile.value) {
      formData.append("proof", proofFile.value);
    }

    await $fetch(`/api/admin/withdrawals/${selectedWithdrawal.value.id}`, {
      method: "PATCH",
      body: formData,
    });

    closeWdModal();
    await refresh();
  } catch (err: any) {
    modalError.value = err?.data?.statusMessage || "Gagal memproses pengajuan.";
  } finally {
    isProcessingWd.value = false;
  }
};

const wdStatusConfig: Record<
  WithdrawalStatus,
  { label: string; classes: string; icon: any }
> = {
  pending: {
    label: "Menunggu Transfer",
    classes: "bg-amber-50 text-amber-800 ring-amber-600/20",
    icon: Clock,
  },
  approved: {
    label: "Selesai Ditransfer",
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
    <!-- Page Header -->
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-stone-900">
        Penarikan Dana EO
      </h1>
      <p class="mt-1 text-sm text-stone-500">
        Verifikasi pengajuan penarikan saldo penjualan tiket dan lampirkan bukti
        transfer ke rekening penyelenggara.
      </p>
    </div>

    <!-- KPI Cards -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div class="rounded-2xl border border-amber-200/90 bg-amber-50/70 p-5">
        <div
          class="flex items-center justify-between text-xs font-semibold text-amber-900"
        >
          <span>Antrean Menunggu Transfer</span>
          <Clock class="h-4 w-4 text-amber-700" />
        </div>
        <p class="mt-2 text-2xl font-extrabold text-amber-950">
          {{ formatRupiah(data?.summary.totalPendingWithdrawalAmount ?? 0) }}
        </p>
        <p class="mt-1 text-[11px] font-medium text-amber-800">
          {{ data?.summary.pendingWithdrawalsCount ?? 0 }} pengajuan perlu
          diproses
        </p>
      </div>

      <div class="rounded-2xl border border-stone-200/90 bg-white p-5">
        <div
          class="flex items-center justify-between text-xs font-medium text-stone-500"
        >
          <span>Total Dana Sudah Ditransfer</span>
          <CheckCircle2 class="h-4 w-4 text-emerald-800" />
        </div>
        <p class="mt-2 text-2xl font-bold text-emerald-800">
          {{ formatRupiah(approvedTotalAmount) }}
        </p>
        <p class="mt-1 text-[11px] text-stone-500">
          Dari {{ approvedCount }} pencairan disetujui
        </p>
      </div>

      <div class="rounded-2xl border border-stone-200/90 bg-white p-5">
        <div
          class="flex items-center justify-between text-xs font-medium text-stone-500"
        >
          <span>Total Dana Rekber Tertahan</span>
          <Wallet class="h-4 w-4 text-stone-600" />
        </div>
        <p class="mt-2 text-2xl font-bold text-stone-900">
          {{ formatRupiah(data?.summary.totalEscrowHeld ?? 0) }}
        </p>
        <p class="mt-1 text-[11px] text-stone-500">
          Dana tiket acara yang masih berlangsung
        </p>
      </div>
    </div>

    <!-- Filter & Search Bar -->
    <div
      class="flex flex-col gap-3 rounded-2xl border border-stone-200/90 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div class="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
        <button
          v-for="tab in statusTabs"
          :key="tab.value"
          type="button"
          :class="[
            'rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors',
            selectedStatus === tab.value
              ? 'bg-stone-900 text-white'
              : 'border border-stone-200 bg-stone-50/70 text-stone-600 hover:bg-stone-100',
          ]"
          @click="selectedStatus = tab.value"
        >
          {{ tab.label }}
        </button>
      </div>

      <div class="relative w-full sm:w-64">
        <Search
          class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
        />
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Cari kode WD, EO, rekening..."
          class="w-full rounded-xl border border-stone-200 bg-white py-2 pl-9 pr-3 text-xs text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none"
        />
      </div>
    </div>

    <!-- Withdrawals Table -->
    <div
      class="overflow-hidden rounded-2xl border border-stone-200/90 bg-white"
    >
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead
            class="border-b border-stone-200 bg-stone-50/80 text-[11px] font-semibold uppercase tracking-wider text-stone-500"
          >
            <tr>
              <th class="px-5 py-3.5">Kode & Waktu Pengajuan</th>
              <th class="px-5 py-3.5">Penyelenggara (EO)</th>
              <th class="px-5 py-3.5">Rekening Tujuan</th>
              <th class="px-5 py-3.5">Nominal Pencairan</th>
              <th class="px-5 py-3.5">Status & Bukti</th>
              <th class="px-5 py-3.5 text-right">Tindakan</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-stone-100 text-xs">
            <tr v-if="filteredWithdrawals.length === 0">
              <td colspan="6" class="px-6 py-14 text-center">
                <div
                  class="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-stone-100 text-stone-400"
                >
                  <ArrowUpRight class="h-5 w-5" />
                </div>
                <p class="mt-3 text-sm font-semibold text-stone-800">
                  Belum ada pengajuan penarikan dana
                </p>
                <p class="mt-1 text-xs text-stone-500">
                  Pengajuan pencairan saldo dari Event Organizer akan muncul di
                  tabel ini.
                </p>
              </td>
            </tr>

            <tr
              v-for="wd in filteredWithdrawals"
              :key="wd.id"
              class="transition-colors hover:bg-stone-50/70"
            >
              <td class="px-5 py-4 align-top">
                <p class="font-mono font-bold text-stone-900">
                  {{ wd.withdrawalCode }}
                </p>
                <p class="mt-0.5 text-[11px] text-stone-500">
                  {{ formatDate(wd.createdAt) }}
                </p>
              </td>

              <td class="px-5 py-4 align-top">
                <p class="font-semibold text-stone-900">
                  {{ wd.organizerDisplay }}
                </p>
                <p class="mt-0.5 text-[11px] text-stone-500">
                  {{ wd.organizerEmail }}
                </p>
              </td>

              <td class="px-5 py-4 align-top">
                <div class="flex items-center gap-1.5 font-bold text-stone-800">
                  <Landmark class="h-3.5 w-3.5 text-emerald-800" />
                  <span>{{ wd.bankName }}</span>
                  <span>•</span>
                  <span class="font-mono">{{ wd.accountNumber }}</span>
                </div>
                <p class="mt-0.5 text-[11px] text-stone-500">
                  a.n. {{ wd.accountHolderName }}
                </p>
              </td>

              <td
                class="px-5 py-4 align-top text-sm font-extrabold text-stone-900"
              >
                {{ formatRupiah(wd.amount) }}
              </td>

              <td class="px-5 py-4 align-top space-y-1.5">
                <span
                  :class="[
                    'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1',
                    wdStatusConfig[wd.status].classes,
                  ]"
                >
                  <component
                    :is="wdStatusConfig[wd.status].icon"
                    class="h-3 w-3"
                  />
                  {{ wdStatusConfig[wd.status].label }}
                </span>

                <p
                  v-if="wd.adminNote"
                  class="max-w-xs text-[11px] text-stone-500"
                >
                  {{ wd.adminNote }}
                </p>

                <a
                  v-if="wd.transferProofUrl"
                  :href="wd.transferProofUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center gap-1 rounded-md bg-stone-100 px-2 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-50 transition-colors"
                >
                  <ExternalLink class="h-3 w-3" />
                  Lihat Bukti TF
                </a>
              </td>

              <td class="px-5 py-4 text-right align-top">
                <div
                  v-if="wd.status === 'pending'"
                  class="inline-flex items-center gap-2"
                >
                  <button
                    type="button"
                    class="rounded-lg bg-emerald-800 px-3 py-1.5 font-semibold text-white hover:bg-emerald-900 transition-colors"
                    @click="openWdModal(wd, 'approved')"
                  >
                    Setujui & Transfer
                  </button>
                  <button
                    type="button"
                    class="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
                    @click="openWdModal(wd, 'rejected')"
                  >
                    Tolak
                  </button>
                </div>
                <span v-else class="text-[11px] text-stone-400">
                  Diproses {{ formatDate(wd.processedAt) }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Modal Konfirmasi Transfer / Penolakan -->
    <Teleport to="body">
      <div
        v-if="selectedWithdrawal"
        class="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-xs"
        @click.self="closeWdModal"
      >
        <div
          class="w-full max-w-md overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xl"
        >
          <div
            class="flex items-center justify-between border-b border-stone-100 px-6 py-4"
          >
            <h2 class="text-base font-bold text-stone-900">
              {{
                actionType === "approved"
                  ? "Konfirmasi Transfer Pencairan"
                  : "Tolak Pengajuan Pencairan"
              }}
            </h2>
            <button
              type="button"
              class="rounded-lg p-1 text-stone-400 hover:bg-stone-100"
              @click="closeWdModal"
            >
              <X class="h-5 w-5" />
            </button>
          </div>

          <form
            class="space-y-4 p-6 text-xs"
            @submit.prevent="confirmWithdrawalAction"
          >
            <div class="space-y-1 rounded-xl bg-stone-50 p-3.5">
              <p class="font-mono font-bold text-stone-900">
                {{ selectedWithdrawal.withdrawalCode }}
              </p>
              <p class="text-base font-extrabold text-emerald-800">
                {{ formatRupiah(selectedWithdrawal.amount) }}
              </p>
              <p class="text-stone-600">
                {{ selectedWithdrawal.bankName }} •
                <strong>{{ selectedWithdrawal.accountNumber }}</strong>
                (a.n. {{ selectedWithdrawal.accountHolderName }})
              </p>
            </div>

            <!-- Upload Bukti Transfer (Khusus Saat Approve) -->
            <div v-if="actionType === 'approved'" class="space-y-2">
              <label class="block font-semibold text-stone-700">
                Lampiran Bukti Transfer <span class="text-rose-500">*</span>
              </label>

              <label
                class="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-stone-300 bg-stone-50/70 px-4 py-5 text-center hover:border-emerald-700 hover:bg-emerald-50/30 transition-colors"
              >
                <Upload class="h-5 w-5 text-emerald-800" />
                <span class="mt-1.5 font-semibold text-stone-800">
                  {{
                    proofFile
                      ? proofFile.name
                      : "Pilih foto struk atau file PDF"
                  }}
                </span>
                <span class="mt-0.5 text-[11px] text-stone-500">
                  JPG, PNG, WEBP, atau PDF (Maks. 3MB)
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  class="hidden"
                  @change="handleFileChange"
                />
              </label>

              <!-- Preview Gambar Bukti Transfer -->
              <div
                v-if="proofPreviewUrl"
                class="overflow-hidden rounded-xl border border-stone-200 bg-stone-100"
              >
                <img
                  :src="proofPreviewUrl"
                  alt="Preview Bukti Transfer"
                  class="max-h-44 w-full object-contain"
                />
              </div>

              <!-- Indikator PDF -->
              <div
                v-else-if="proofFile"
                class="flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-stone-700"
              >
                <FileText class="h-4 w-4 text-emerald-800" />
                <span class="truncate font-medium">{{ proofFile.name }}</span>
              </div>
            </div>

            <div>
              <label class="block font-semibold text-stone-700">
                {{
                  actionType === "approved"
                    ? "Catatan / Nomor Referensi Transfer"
                    : "Alasan Penolakan"
                }}
              </label>
              <textarea
                v-model="adminNote"
                rows="3"
                required
                :placeholder="
                  actionType === 'approved'
                    ? 'Contoh: Transfer berhasil via BCA ref #882910...'
                    : 'Contoh: Nama pemilik rekening tidak sesuai...'
                "
                class="mt-1.5 w-full rounded-xl border border-stone-200 p-3 text-xs text-stone-900 focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div
              v-if="modalError"
              class="rounded-xl bg-rose-50 px-3.5 py-2.5 font-medium text-rose-700"
            >
              {{ modalError }}
            </div>

            <div class="flex justify-end gap-2 pt-2">
              <button
                type="button"
                class="rounded-xl border border-stone-200 px-4 py-2 font-semibold text-stone-600 hover:bg-stone-50"
                @click="closeWdModal"
              >
                Batal
              </button>
              <button
                type="submit"
                :disabled="isProcessingWd"
                :class="[
                  'inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-semibold text-white disabled:opacity-50',
                  actionType === 'approved'
                    ? 'bg-emerald-800 hover:bg-emerald-900'
                    : 'bg-rose-700 hover:bg-rose-800',
                ]"
              >
                <Loader2 v-if="isProcessingWd" class="h-4 w-4 animate-spin" />
                {{
                  actionType === "approved"
                    ? "Konfirmasi Selesai"
                    : "Tolak Pengajuan"
                }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>
