<script setup lang="ts">
import { LogOut, Mail, Phone, ShieldCheck, User } from "@lucide/vue";

definePageMeta({
  layout: "attendee",
  middleware: "attendee",
});

const { logout, isLoading: isLoggingOut } = useAuth();

const { data: authData } = await useFetch<{
  user: {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    role: string;
  } | null;
}>("/api/auth/me");

const user = computed(() => authData.value?.user);
</script>

<template>
  <div class="space-y-4 p-4">
    <h1 class="text-lg font-bold text-stone-900">Akun Saya</h1>

    <div
      v-if="user"
      class="rounded-2xl border border-stone-200/90 bg-white p-5 space-y-4"
    >
      <div class="flex items-center gap-3.5">
        <div
          class="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-800 text-base font-bold text-white"
        >
          {{ user.name.charAt(0).toUpperCase() }}
        </div>
        <div>
          <h2 class="text-base font-bold text-stone-900">{{ user.name }}</h2>
          <span
            class="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800"
          >
            <ShieldCheck class="h-3 w-3" />
            Peserta Terverifikasi
          </span>
        </div>
      </div>

      <div
        class="space-y-2.5 border-t border-stone-100 pt-4 text-xs text-stone-600"
      >
        <div class="flex items-center gap-2.5">
          <Mail class="h-4 w-4 text-stone-400" />
          <span>{{ user.email }}</span>
        </div>
        <div class="flex items-center gap-2.5">
          <Phone class="h-4 w-4 text-stone-400" />
          <span>{{ user.phone || "Nomor WhatsApp belum diisi" }}</span>
        </div>
      </div>
    </div>

    <button
      type="button"
      :disabled="isLoggingOut"
      class="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 py-3.5 text-xs font-bold text-rose-600 hover:bg-rose-100 disabled:opacity-50 transition-colors"
      @click="logout"
    >
      <LogOut class="h-4 w-4" />
      {{ isLoggingOut ? "Sedang keluar..." : "Keluar dari Akun" }}
    </button>
  </div>
</template>
