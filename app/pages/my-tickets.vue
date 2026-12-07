<script setup lang="ts">
import { Ticket, QrCode, Compass } from "@lucide/vue";

definePageMeta({
  layout: "attendee",
  middleware: "attendee",
});

const activeTab = ref<"active" | "past">("active");
</script>

<template>
  <div class="space-y-4 p-4">
    <div>
      <h1 class="text-lg font-bold text-stone-900">Tiketku</h1>
      <p class="text-xs text-stone-500">
        Tunjukkan QR Code e-ticket saat registrasi ulang di lokasi.
      </p>
    </div>

    <!-- Sub-Tabs -->
    <div
      class="grid grid-cols-2 rounded-xl bg-stone-200/70 p-1 text-xs font-semibold"
    >
      <button
        type="button"
        :class="[
          'rounded-lg py-2 transition-colors',
          activeTab === 'active'
            ? 'bg-white text-emerald-900 shadow-2xs'
            : 'text-stone-600',
        ]"
        @click="activeTab = 'active'"
      >
        Tiket Aktif
      </button>
      <button
        type="button"
        :class="[
          'rounded-lg py-2 transition-colors',
          activeTab === 'past'
            ? 'bg-white text-emerald-900 shadow-2xs'
            : 'text-stone-600',
        ]"
        @click="activeTab = 'past'"
      >
        Riwayat
      </button>
    </div>

    <!-- Empty State Placeholder -->
    <div
      class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white px-5 py-14 text-center"
    >
      <div
        class="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-800"
      >
        <QrCode class="h-6 w-6" />
      </div>
      <h2 class="mt-3 text-sm font-bold text-stone-900">
        {{
          activeTab === "active"
            ? "Belum ada tiket aktif"
            : "Belum ada riwayat acara"
        }}
      </h2>
      <p class="mt-1 max-w-xs text-xs text-stone-500">
        E-ticket akan muncul otomatis di sini setelah pembayaranmu
        terkonfirmasi.
      </p>
      <NuxtLink
        to="/explore"
        class="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white"
      >
        <Compass class="h-4 w-4" />
        Cari Acara Sekarang
      </NuxtLink>
    </div>
  </div>
</template>
