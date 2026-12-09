<script setup lang="ts">
import { Search, Users, ChevronRight, Mail, Phone, Ticket } from "@lucide/vue";

definePageMeta({
  layout: "admin",
  middleware: "admin",
});

interface AttendeeAccount {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  createdAt: string;
  totalTickets: number;
  eventsCount: number;
  totalSpent: number;
}

const headers = useRequestHeaders(["cookie"]);
const { data: attendees } = await useFetch<AttendeeAccount[]>(
  "/api/admin/users/attendees",
  {
    headers,
    default: () => [],
  },
);

const searchQuery = ref("");

const filteredAttendees = computed(() => {
  const kw = searchQuery.value.toLowerCase().trim();
  if (!kw) return attendees.value;
  return attendees.value.filter(
    (u) =>
      u.name.toLowerCase().includes(kw) ||
      u.email.toLowerCase().includes(kw) ||
      (u.phone && u.phone.toLowerCase().includes(kw)),
  );
});

const formatCurrency = (val: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(val || 0);
};

const formatDate = (iso: string) => {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
};

const getInitials = (name: string) => {
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("");
};
</script>

<template>
  <div class="space-y-6 pb-12">
    <!-- Header -->
    <div
      class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
    >
      <div>
        <h1 class="text-2xl font-bold tracking-tight text-stone-900">
          Akun Peserta
        </h1>
        <p class="mt-1 text-sm text-stone-500">
          Daftar akun peserta terdaftar beserta riwayat keikutsertaan acara.
        </p>
      </div>

      <div
        class="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700"
      >
        <Users class="h-4 w-4 text-emerald-800" />
        <span>{{ attendees.length }} Akun Peserta</span>
      </div>
    </div>

    <!-- Search Bar -->
    <div class="rounded-2xl border border-stone-200/90 bg-white p-4">
      <div class="relative max-w-md">
        <Search
          class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
        />
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Cari nama peserta, email, atau nomor telepon..."
          class="w-full rounded-xl border border-stone-200 bg-white py-2.5 pl-10 pr-4 text-xs text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none"
        />
      </div>
    </div>

    <!-- Table Daftar Peserta -->
    <div
      class="overflow-hidden rounded-2xl border border-stone-200/90 bg-white"
    >
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead
            class="border-b border-stone-200 bg-stone-50/80 text-[11px] font-semibold uppercase tracking-wider text-stone-500"
          >
            <tr>
              <th class="px-5 py-3.5">Peserta</th>
              <th class="px-5 py-3.5">Kontak</th>
              <th class="px-5 py-3.5">Acara Diikuti</th>
              <th class="px-5 py-3.5">Total Transaksi</th>
              <th class="px-5 py-3.5">Bergabung</th>
              <th class="px-5 py-3.5 text-right">Detail</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-stone-100 text-xs">
            <tr v-if="filteredAttendees.length === 0">
              <td colspan="6" class="px-5 py-12 text-center text-stone-500">
                Tidak ada akun peserta yang sesuai dengan pencarian.
              </td>
            </tr>
            <tr
              v-for="u in filteredAttendees"
              :key="u.id"
              class="group cursor-pointer transition-colors hover:bg-emerald-950/[0.025]"
              @click="navigateTo(`/admin/users/attendees/${u.id}`)"
            >
              <td class="px-5 py-3.5">
                <div class="flex items-center gap-3">
                  <div
                    class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-900"
                  >
                    {{ getInitials(u.name) }}
                  </div>
                  <div>
                    <p
                      class="font-bold text-stone-900 group-hover:text-emerald-900"
                    >
                      {{ u.name }}
                    </p>
                    <p class="text-[11px] text-stone-400">ID #{{ u.id }}</p>
                  </div>
                </div>
              </td>
              <td class="px-5 py-3.5 space-y-0.5 text-stone-600">
                <p class="flex items-center gap-1.5">
                  <Mail class="h-3.5 w-3.5 text-stone-400" />
                  {{ u.email }}
                </p>
                <p class="flex items-center gap-1.5 text-[11px] text-stone-500">
                  <Phone class="h-3 w-3 text-stone-400" />
                  {{ u.phone || "-" }}
                </p>
              </td>
              <td class="px-5 py-3.5">
                <span
                  class="inline-flex items-center gap-1.5 rounded-lg bg-stone-100 px-2.5 py-1 font-semibold text-stone-800"
                >
                  <Ticket class="h-3.5 w-3.5 text-emerald-800" />
                  {{ u.eventsCount }} acara ({{ u.totalTickets }} tiket)
                </span>
              </td>
              <td class="px-5 py-3.5 font-bold text-stone-900">
                {{ formatCurrency(u.totalSpent) }}
              </td>
              <td class="px-5 py-3.5 text-stone-500">
                {{ formatDate(u.createdAt) }}
              </td>
              <td class="px-5 py-3.5 text-right">
                <span
                  class="inline-flex items-center gap-0.5 font-semibold text-emerald-800 group-hover:translate-x-0.5 transition-transform"
                >
                  Lihat
                  <ChevronRight class="h-4 w-4" />
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
