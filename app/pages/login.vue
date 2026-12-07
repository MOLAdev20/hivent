<script setup lang="ts">
import { Ticket, Info, AlertCircle } from "@lucide/vue";

const route = useRoute();
const { login, isLoading, errorMessage } = useAuth();

const email = ref("");
const password = ref("");

// Ambil pesan redirect dari query URL (jika ada)
const redirectMessage = computed(() => {
  return typeof route.query.message === "string" ? route.query.message : "";
});

const handleSubmit = () => {
  const redirectPath =
    typeof route.query.redirect === "string" ? route.query.redirect : undefined;

  login({ email: email.value, password: password.value }, redirectPath);
};
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-slate-50 px-4">
    <div
      class="w-full max-w-md bg-white p-8 rounded-2xl shadow-sm border border-slate-200"
    >
      <div
        class="flex items-center gap-2 text-indigo-600 font-bold text-xl mb-2"
      >
        <Ticket class="w-6 h-6" />
        <span>Hivent</span>
      </div>
      <h1 class="text-2xl font-bold text-slate-900 mb-6">Masuk ke Akun</h1>

      <div
        v-if="errorMessage"
        class="mb-4 p-3 rounded-lg bg-red-50 text-red-600 text-sm"
      >
        {{ errorMessage }}
      </div>

      <div
        v-if="redirectMessage && !errorMessage"
        class="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900"
      >
        <Info class="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p>{{ redirectMessage }}</p>
      </div>

      <div
        v-if="errorMessage"
        class="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs leading-relaxed text-rose-800"
      >
        <AlertCircle class="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
        <p>{{ errorMessage }}</p>
      </div>
      <form @submit.prevent="handleSubmit" class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1"
            >Email</label
          >
          <input
            v-model="email"
            type="email"
            required
            class="w-full px-3.5 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1"
            >Password</label
          >
          <input
            v-model="password"
            type="password"
            required
            class="w-full px-3.5 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <button
          type="submit"
          :disabled="isLoading"
          class="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition disabled:opacity-50"
        >
          {{ isLoading ? "Memproses..." : "Masuk" }}
        </button>
      </form>

      <p class="mt-6 text-center text-sm text-slate-600">
        Belum punya akun?
        <NuxtLink
          to="/register"
          class="text-indigo-600 font-medium hover:underline"
          >Daftar sekarang</NuxtLink
        >
      </p>
    </div>
  </div>
</template>
