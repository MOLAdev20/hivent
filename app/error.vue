<script setup lang="ts">
import type { NuxtError } from "#app";
import { Compass, ArrowLeft, ShieldAlert } from "@lucide/vue";

const props = defineProps<{
  error: NuxtError;
}>();

const is404 = computed(() => props.error?.statusCode === 404);

const title = computed(() => {
  if (is404.value) return "Halaman Tidak Ditemukan";
  return props.error?.statusMessage || "Terjadi Kesalahan";
});

const description = computed(() => {
  const customDesc = (props.error?.data as { description?: string } | undefined)
    ?.description;
  if (customDesc) return customDesc;

  if (is404.value) {
    return "Maaf, halaman atau acara yang kamu cari tidak dapat ditemukan, sudah dihapus, atau tautannya keliru.";
  }
  return "Sistem mengalami kendala saat memproses permintaanmu. Silakan coba beberapa saat lagi.";
});

const handleBackHome = () => {
  clearError({ redirect: "/" });
};
</script>

<template>
  <div
    class="min-h-screen flex flex-col items-center justify-center bg-stone-50 px-4 py-16 text-stone-900 font-sans antialiased"
  >
    <div
      class="w-full max-w-md rounded-3xl border border-stone-200/90 bg-white p-8 text-center shadow-xs"
    >
      <!-- Icon Badge -->
      <div
        class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800 ring-1 ring-emerald-800/15"
      >
        <Compass v-if="is404" class="h-7 w-7" :stroke-width="1.8" />
        <ShieldAlert v-else class="h-7 w-7 text-rose-600" :stroke-width="1.8" />
      </div>

      <!-- Status Code -->
      <p
        class="mt-5 text-xs font-extrabold uppercase tracking-widest text-emerald-800"
      >
        Error {{ error?.statusCode || 404 }}
      </p>

      <!-- Title & Description -->
      <h1 class="mt-2 text-2xl font-bold tracking-tight text-stone-900">
        {{ title }}
      </h1>

      <p class="mt-2.5 text-sm leading-relaxed text-stone-500">
        {{ description }}
      </p>

      <!-- Action Button -->
      <div class="mt-7">
        <button
          type="button"
          class="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-xs font-semibold text-white shadow-xs hover:bg-emerald-900 transition-colors"
          @click="handleBackHome"
        >
          <ArrowLeft class="h-4 w-4" />
          Kembali ke Beranda Hivent
        </button>
      </div>
    </div>

    <p class="mt-6 text-xs text-stone-400">
      Hivent Indonesia • Platform Ticketing Berbasis Rekber
    </p>
  </div>
</template>
