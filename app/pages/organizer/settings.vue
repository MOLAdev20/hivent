<script setup lang="ts">
import {
  Building2,
  Landmark,
  Save,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
} from "@lucide/vue";

definePageMeta({
  layout: "organizer",
  middleware: "organizer",
});

interface SettingsResponse {
  user: { id: number; name: string; email: string };
  profile: {
    id: number;
    brandName: string;
    contactPhone: string;
    bio: string | null;
    bankName: string;
    accountNumber: string;
    accountHolderName: string;
  } | null;
}

const headers = useRequestHeaders(["cookie"]);
const { data, refresh } = await useFetch<SettingsResponse>(
  "/api/organizer/settings",
  {
    headers,
  },
);

const bankOptions = [
  "BCA",
  "Bank Mandiri",
  "BNI",
  "BRI",
  "BSI (Bank Syariah Indonesia)",
  "CIMB Niaga",
  "Bank Permata",
  "Danamon",
  "Bank Jago",
  "SeaBank",
];

const form = reactive({
  brandName: data.value?.profile?.brandName || data.value?.user?.name || "",
  contactPhone: data.value?.profile?.contactPhone || "",
  bio: data.value?.profile?.bio || "",
  bankName: data.value?.profile?.bankName || "BCA",
  accountNumber: data.value?.profile?.accountNumber || "",
  accountHolderName: data.value?.profile?.accountHolderName || "",
});

const isSaving = ref(false);
const saveSuccess = ref(false);
const saveError = ref("");

const saveSettings = async () => {
  isSaving.value = true;
  saveSuccess.value = false;
  saveError.value = "";

  try {
    await $fetch("/api/organizer/settings", {
      method: "PUT",
      body: form,
    });
    await refresh();
    saveSuccess.value = true;
    setTimeout(() => {
      saveSuccess.value = false;
    }, 3500);
  } catch (err: any) {
    saveError.value =
      err?.data?.statusMessage || "Gagal menyimpan pengaturan EO.";
  } finally {
    isSaving.value = false;
  }
};
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-6 pb-16">
    <!-- Header -->
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-stone-900">
        Pengaturan Penyelenggara
      </h1>
      <p class="mt-1 text-sm text-stone-500">
        Lengkapi identitas penyelenggara dan rekening bank tujuan pencairan dana
        rekber.
      </p>
    </div>

    <!-- Alert Feedback -->
    <div
      v-if="saveSuccess"
      class="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900"
    >
      <CheckCircle2 class="h-4 w-4 shrink-0 text-emerald-700" />
      Pengaturan penyelenggara dan rekening bank berhasil disimpan.
    </div>

    <div
      v-if="saveError"
      class="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800"
    >
      <AlertCircle class="h-4 w-4 shrink-0 text-rose-600" />
      {{ saveError }}
    </div>

    <form class="space-y-6" @submit.prevent="saveSettings">
      <!-- Section 1: Profil Penyelenggara -->
      <section
        class="rounded-2xl border border-stone-200/90 bg-white p-6 space-y-5"
      >
        <div class="flex items-center gap-2.5 border-b border-stone-100 pb-4">
          <div
            class="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800"
          >
            <Building2 class="h-4 w-4" />
          </div>
          <div>
            <h2 class="text-sm font-bold text-stone-900">
              Identitas Event Organizer
            </h2>
            <p class="text-xs text-stone-500">
              Informasi publik yang tampil pada profil penyelenggara.
            </p>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label class="block text-xs font-semibold text-stone-700">
              Nama Penyelenggara / Brand EO <span class="text-rose-500">*</span>
            </label>
            <input
              v-model="form.brandName"
              type="text"
              required
              placeholder="Contoh: Karsa Kreatif EO"
              class="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <div>
            <label class="block text-xs font-semibold text-stone-700">
              Nomor WhatsApp / Telepon Aktif
              <span class="text-rose-500">*</span>
            </label>
            <input
              v-model="form.contactPhone"
              type="tel"
              required
              placeholder="081234567890"
              class="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-stone-700"
            >Deskripsi Singkat EO</label
          >
          <textarea
            v-model="form.bio"
            rows="3"
            placeholder="Ceritakan singkat tentang komunitas atau event organizer kamu..."
            class="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none"
          />
        </div>
      </section>

      <!-- Section 2: Rekening Pencairan Dana -->
      <section
        class="rounded-2xl border border-stone-200/90 bg-white p-6 space-y-5"
      >
        <div
          class="flex items-center justify-between border-b border-stone-100 pb-4"
        >
          <div class="flex items-center gap-2.5">
            <div
              class="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700"
            >
              <Landmark class="h-4 w-4" />
            </div>
            <div>
              <h2 class="text-sm font-bold text-stone-900">
                Rekening Bank Pencairan (Payout)
              </h2>
              <p class="text-xs text-stone-500">
                Dana tiket yang sudah dilepas dari rekber akan ditransfer ke
                rekening ini.
              </p>
            </div>
          </div>

          <span
            class="hidden sm:inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-1 text-[11px] font-medium text-stone-600"
          >
            <ShieldCheck class="h-3.5 w-3.5 text-emerald-700" />
            Wajib untuk Withdraw
          </span>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label class="block text-xs font-semibold text-stone-700">
              Nama Bank <span class="text-rose-500">*</span>
            </label>
            <select
              v-model="form.bankName"
              required
              class="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none"
            >
              <option v-for="bank in bankOptions" :key="bank" :value="bank">
                {{ bank }}
              </option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-semibold text-stone-700">
              Nomor Rekening <span class="text-rose-500">*</span>
            </label>
            <input
              v-model="form.accountNumber"
              type="text"
              inputmode="numeric"
              required
              placeholder="Contoh: 1234567890"
              class="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 font-mono text-sm text-stone-900 focus:border-emerald-700 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-stone-700">
            Nama Pemilik Rekening (Sesuai Buku Tabungan)
            <span class="text-rose-500">*</span>
          </label>
          <input
            v-model="form.accountHolderName"
            type="text"
            required
            placeholder="Contoh: PT KARSA KREATIF INDONESIA"
            class="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm uppercase text-stone-900 focus:border-emerald-700 focus:outline-none"
          />
        </div>
      </section>

      <!-- Submit Button -->
      <div class="flex justify-end">
        <button
          type="submit"
          :disabled="isSaving"
          class="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-emerald-900 disabled:opacity-50 transition-colors"
        >
          <Loader2 v-if="isSaving" class="h-4 w-4 animate-spin" />
          <Save v-else class="h-4 w-4" />
          {{ isSaving ? "Menyimpan..." : "Simpan Pengaturan" }}
        </button>
      </div>
    </form>
  </div>
</template>
