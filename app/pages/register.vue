<script setup lang="ts">
import { Ticket, User, CalendarPlus, AlertCircle, Loader2 } from "@lucide/vue";

const route = useRoute();
const { register, isLoading, errorMessage } = useAuth();

// Baca query ?role=organizer jika user datang dari tombol "Buat Acara (EO)"
const initialRole =
  String(route.query.role).toUpperCase() === "ORGANIZER"
    ? "ORGANIZER"
    : "ATTENDEE";

const role = ref<"ATTENDEE" | "ORGANIZER">(initialRole);
const name = ref("");
const email = ref("");
const phone = ref("");
const password = ref("");

const handleSubmit = () => {
  const redirectPath =
    typeof route.query.redirect === "string" ? route.query.redirect : undefined;

  register(
    {
      role: role.value,
      name: name.value,
      email: email.value,
      phone: phone.value || undefined,
      password: password.value,
    },
    redirectPath,
  );
};
</script>

<template>
  <div
    class="min-h-screen flex items-center justify-center bg-stone-50 px-4 py-12 font-sans antialiased"
  >
    <div
      class="w-full max-w-md rounded-3xl border border-stone-200/90 bg-white p-7 shadow-xs sm:p-8"
    >
      <!-- Brand -->
      <NuxtLink to="/" class="inline-flex items-center gap-2 text-emerald-800">
        <Ticket class="h-6 w-6" />
        <span class="text-xl font-bold tracking-tight text-stone-900"
          >Hivent</span
        >
      </NuxtLink>

      <h1 class="mt-4 text-2xl font-bold tracking-tight text-stone-900">
        Buat Akun Baru
      </h1>
      <p class="mt-1 text-xs text-stone-500">
        Pilih tujuan penggunaan akunmu terlebih dahulu.
      </p>

      <!-- Error Alert -->
      <div
        v-if="errorMessage"
        class="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800"
      >
        <AlertCircle class="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
        <p>{{ errorMessage }}</p>
      </div>

      <form class="mt-5 space-y-4" @submit.prevent="handleSubmit">
        <!-- ROLE SELECTOR CARDS -->
        <div class="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            :class="[
              'flex flex-col items-start rounded-2xl border p-3.5 text-left transition-all',
              role === 'ATTENDEE'
                ? 'border-emerald-800 bg-emerald-50/70 ring-2 ring-emerald-800/15'
                : 'border-stone-200 bg-white hover:bg-stone-50',
            ]"
            @click="role = 'ATTENDEE'"
          >
            <User
              :class="[
                'h-4 w-4',
                role === 'ATTENDEE' ? 'text-emerald-800' : 'text-stone-400',
              ]"
            />
            <span class="mt-2 text-xs font-bold text-stone-900"
              >Peserta Acara</span
            >
            <span class="mt-0.5 text-[11px] leading-tight text-stone-500">
              Beli tiket & ikuti event
            </span>
          </button>

          <button
            type="button"
            :class="[
              'flex flex-col items-start rounded-2xl border p-3.5 text-left transition-all',
              role === 'ORGANIZER'
                ? 'border-emerald-800 bg-emerald-50/70 ring-2 ring-emerald-800/15'
                : 'border-stone-200 bg-white hover:bg-stone-50',
            ]"
            @click="role = 'ORGANIZER'"
          >
            <CalendarPlus
              :class="[
                'h-4 w-4',
                role === 'ORGANIZER' ? 'text-emerald-800' : 'text-stone-400',
              ]"
            />
            <span class="mt-2 text-xs font-bold text-stone-900"
              >Event Organizer</span
            >
            <span class="mt-0.5 text-[11px] leading-tight text-stone-500">
              Buat & kelola penjualan tiket
            </span>
          </button>
        </div>

        <!-- Nama Lengkap / Nama EO -->
        <div class="space-y-1.5">
          <label class="text-xs font-semibold text-stone-700">
            {{
              role === "ORGANIZER" ? "Nama Penyelenggara / EO" : "Nama Lengkap"
            }}
          </label>
          <input
            v-model="name"
            type="text"
            required
            :placeholder="
              role === 'ORGANIZER'
                ? 'Contoh: Karsa Kreatif EO'
                : 'Nama sesuai identitas'
            "
            class="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
          />
        </div>

        <!-- Email -->
        <div class="space-y-1.5">
          <label class="text-xs font-semibold text-stone-700">Email</label>
          <input
            v-model="email"
            type="email"
            required
            placeholder="nama@email.com"
            class="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
          />
        </div>

        <!-- No. WhatsApp -->
        <div class="space-y-1.5">
          <label class="text-xs font-semibold text-stone-700">
            No. WhatsApp
            <span class="font-normal text-stone-400">
              {{ role === "ORGANIZER" ? "(Direkomendasikan)" : "(Opsional)" }}
            </span>
          </label>
          <input
            v-model="phone"
            type="tel"
            placeholder="0812..."
            class="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
          />
        </div>

        <!-- Password -->
        <div class="space-y-1.5">
          <label class="text-xs font-semibold text-stone-700">Password</label>
          <input
            v-model="password"
            type="password"
            required
            minlength="6"
            placeholder="Minimal 6 karakter"
            class="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
          />
        </div>

        <button
          type="submit"
          :disabled="isLoading"
          class="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 py-3 text-xs font-semibold text-white shadow-xs hover:bg-emerald-900 disabled:opacity-50 transition-colors"
        >
          <Loader2 v-if="isLoading" class="h-4 w-4 animate-spin" />
          {{
            isLoading
              ? "Memproses..."
              : role === "ORGANIZER"
                ? "Daftar sebagai EO"
                : "Daftar Sekarang"
          }}
        </button>
      </form>

      <p class="mt-6 text-center text-xs text-stone-500">
        Sudah punya akun?
        <NuxtLink
          to="/login"
          class="font-semibold text-emerald-800 hover:underline"
        >
          Masuk di sini
        </NuxtLink>
      </p>
    </div>
  </div>
</template>
