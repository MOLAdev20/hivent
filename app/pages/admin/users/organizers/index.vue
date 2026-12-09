<script setup lang="ts">
import {
  Search,
  Building2,
  ChevronRight,
  Mail,
  Phone,
  CalendarDays,
  Landmark,
  AlertCircle,
} from "@lucide/vue";

definePageMeta({
  layout: "admin",
  middleware: "admin",
});

interface OrganizerAccount {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  createdAt: string;
  brandName: string | null;
  contactPhone: string | null;
  bankName: string | null;
  accountNumber: string | null;
  accountHolderName: string | null;
  displayName: string;
  hasBankAccount: boolean;
  eventsCount: number;
  publishedEventsCount: number;
}

const headers = useRequestHeaders(["cookie"]);
const { data: organizers } = await useFetch<OrganizerAccount[]>(
  "/api/admin/users/organizers",
  {
    headers,
    default: () => [],
  },
);

const searchQuery = ref("");

const filteredOrganizers = computed(() => {
  const kw = searchQuery.value.toLowerCase().trim();
  if (!kw) return organizers.value;
  return organizers.value.filter(
    (eo) =>
      eo.displayName.toLowerCase().includes(kw) ||
      eo.name.toLowerCase().includes(kw) ||
      eo.email.toLowerCase().includes(kw),
  );
});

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
          Akun Event Organizer (EO)
        </h1>
        <p class="mt-1 text-sm text-stone-500">
          Daftar penyelenggara acara, kelengkapan rekening payout, dan
          portofolio acara.
        </p>
      </div>

      <div
        class="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700"
      >
        <Building2 class="h-4 w-4 text-emerald-800" />
        <span>{{ organizers.length }} Akun EO</span>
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
          placeholder="Cari nama brand EO, PIC, atau email..."
          class="w-full rounded-xl border border-stone-200 bg-white py-2.5 pl-10 pr-4 text-xs text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none"
        />
      </div>
    </div>

    <!-- Table Daftar EO -->
    <div
      class="overflow-hidden rounded-2xl border border-stone-200/90 bg-white"
    >
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead
            class="border-b border-stone-200 bg-stone-50/80 text-[11px] font-semibold uppercase tracking-wider text-stone-500"
          >
            <tr>
              <th class="px-5 py-3.5">Penyelenggara / Brand</th>
              <th class="px-5 py-3.5">Kontak</th>
              <th class="px-5 py-3.5">Rekening Payout</th>
              <th class="px-5 py-3.5">Acara Dikelola</th>
              <th class="px-5 py-3.5 text-right">Detail</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-stone-100 text-xs">
            <tr v-if="filteredOrganizers.length === 0">
              <td colspan="5" class="px-5 py-12 text-center text-stone-500">
                Tidak ada akun EO yang sesuai dengan pencarian.
              </td>
            </tr>
            <tr
              v-for="eo in filteredOrganizers"
              :key="eo.id"
              class="group cursor-pointer transition-colors hover:bg-emerald-950/[0.025]"
              @click="navigateTo(`/admin/users/organizers/${eo.id}`)"
            >
              <td class="px-5 py-3.5">
                <div class="flex items-center gap-3">
                  <div
                    class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-800 text-xs font-bold text-white"
                  >
                    {{ getInitials(eo.displayName) }}
                  </div>
                  <div>
                    <p
                      class="font-bold text-stone-900 group-hover:text-emerald-900"
                    >
                      {{ eo.displayName }}
                    </p>
                    <p class="text-[11px] text-stone-500">PIC: {{ eo.name }}</p>
                  </div>
                </div>
              </td>
              <td class="px-5 py-3.5 space-y-0.5 text-stone-600">
                <p class="flex items-center gap-1.5">
                  <Mail class="h-3.5 w-3.5 text-stone-400" />
                  {{ eo.email }}
                </p>
                <p class="flex items-center gap-1.5 text-[11px] text-stone-500">
                  <Phone class="h-3 w-3 text-stone-400" />
                  {{ eo.contactPhone || eo.phone || "-" }}
                </p>
              </td>
              <td class="px-5 py-3.5">
                <div v-if="eo.hasBankAccount" class="space-y-0.5">
                  <p
                    class="inline-flex items-center gap-1 font-semibold text-stone-800"
                  >
                    <Landmark class="h-3.5 w-3.5 text-emerald-700" />
                    {{ eo.bankName }} •
                    <span class="font-mono">{{ eo.accountNumber }}</span>
                  </p>
                  <p class="text-[11px] text-stone-500">
                    {{ eo.accountHolderName }}
                  </p>
                </div>
                <span
                  v-else
                  class="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800"
                >
                  <AlertCircle class="h-3 w-3" />
                  Belum diatur
                </span>
              </td>
              <td class="px-5 py-3.5">
                <span
                  class="inline-flex items-center gap-1.5 rounded-lg bg-stone-100 px-2.5 py-1 font-semibold text-stone-800"
                >
                  <CalendarDays class="h-3.5 w-3.5 text-emerald-800" />
                  {{ eo.eventsCount }} acara ({{ eo.publishedEventsCount }}
                  tayang)
                </span>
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
