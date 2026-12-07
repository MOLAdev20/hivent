<script setup lang="ts">
import { ReceiptText, ShieldCheck } from "@lucide/vue";

definePageMeta({
  layout: "attendee",
  middleware: "attendee",
});
</script>

<template>
  <div class="space-y-4 p-4">
    <div>
      <h1 class="text-lg font-bold text-stone-900">Transaksi</h1>
      <p class="text-xs text-stone-500">
        Pantau status pembayaran dan perlindungan dana rekber.
      </p>
    </div>

    <div
      class="flex items-start gap-2.5 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-3.5 text-xs text-emerald-900"
    >
      <ShieldCheck class="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
      <p class="leading-relaxed">
        Setiap transaksi yang berstatus
        <strong>Lunas (Ditahan Rekber)</strong> dijamin aman hingga
        penyelenggara menyelesaikan acara.
      </p>
    </div>

    <div
      class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white px-5 py-14 text-center"
    >
      <ReceiptText class="h-8 w-8 text-stone-400" />
      <h2 class="mt-3 text-sm font-bold text-stone-900">
        Belum ada riwayat pesanan
      </h2>
      <p class="mt-1 text-xs text-stone-500">
        Pesanan tiket yang kamu buat akan tercatat rapi di halaman ini.
      </p>
    </div>
  </div>
</template>
