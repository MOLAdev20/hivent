<script setup lang="ts">
import {
  ArrowUpRight,
  Unlock,
  CalendarDays,
  Users,
  Building2,
  Menu,
  X,
  ExternalLink,
  LogOut,
  ShieldCheck,
} from "@lucide/vue";

const isSidebarOpen = ref(false);
const route = useRoute();
const { logout, isLoading: isLoggingOut } = useAuth();

const { data: authData } = await useFetch<{
  user: { id: number; name: string; email: string; role: string } | null;
}>("/api/auth/me");

const adminUser = computed(() => authData.value?.user);

const adminInitials = computed(() => {
  const name = adminUser.value?.name || "AD";
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("");
});

const menuGroups = [
  {
    title: "Operasional & Rekber",
    items: [
      { name: "Penarikan Dana", href: "/admin", icon: ArrowUpRight },
      { name: "Pelepasan Rekber", href: "/admin/escrow", icon: Unlock },
      { name: "Daftar Acara", href: "/admin/events", icon: CalendarDays },
    ],
  },
  {
    title: "Manajemen Pengguna",
    items: [
      { name: "Akun Peserta", href: "/admin/users/attendees", icon: Users },
      { name: "Akun EO", href: "/admin/users/organizers", icon: Building2 },
    ],
  },
];

const isActive = (href: string) => {
  if (href === "/admin") return route.path === "/admin";
  return route.path.startsWith(href);
};
</script>

<template>
  <div class="min-h-screen bg-stone-50 text-stone-900 font-sans antialiased">
    <!-- Mobile Backdrop -->
    <div
      v-if="isSidebarOpen"
      class="fixed inset-0 z-40 bg-stone-900/40 backdrop-blur-sm lg:hidden"
      @click="isSidebarOpen = false"
    />

    <!-- Sidebar -->
    <aside
      :class="[
        'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-stone-200 bg-white transition-transform duration-200 ease-out lg:translate-x-0',
        isSidebarOpen ? 'translate-x-0' : '-translate-x-full',
      ]"
    >
      <!-- Brand Header -->
      <div
        class="flex h-16 items-center justify-between border-b border-stone-100 px-6"
      >
        <NuxtLink to="/admin" class="flex items-center gap-2.5">
          <div
            class="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-800 font-bold tracking-tight text-white"
          >
            H
          </div>
          <div class="flex items-baseline gap-1.5">
            <span class="text-lg font-bold tracking-tight text-stone-900"
              >Hivent</span
            >
            <span
              class="rounded bg-emerald-900/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-900"
            >
              Admin
            </span>
          </div>
        </NuxtLink>

        <button
          type="button"
          class="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 lg:hidden"
          @click="isSidebarOpen = false"
        >
          <X class="h-5 w-5" />
        </button>
      </div>

      <!-- Navigation Groups -->
      <nav class="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        <div v-for="group in menuGroups" :key="group.title" class="space-y-1">
          <p
            class="px-3.5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-stone-400"
          >
            {{ group.title }}
          </p>

          <NuxtLink
            v-for="item in group.items"
            :key="item.name"
            :to="item.href"
            :class="[
              'group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
              isActive(item.href)
                ? 'bg-emerald-900/5 font-semibold text-emerald-900'
                : 'text-stone-600 hover:bg-stone-100/80 hover:text-stone-900',
            ]"
            @click="isSidebarOpen = false"
          >
            <component
              :is="item.icon"
              :class="[
                'h-5 w-5 shrink-0 transition-colors',
                isActive(item.href)
                  ? 'text-emerald-800'
                  : 'text-stone-400 group-hover:text-stone-600',
              ]"
              :stroke-width="1.8"
            />
            {{ item.name }}
          </NuxtLink>
        </div>
      </nav>

      <!-- Bottom Status Card & Logout -->
      <div class="space-y-3 p-4">
        <div class="rounded-xl border border-stone-200/80 bg-stone-50 p-3.5">
          <div class="flex items-center justify-between text-xs text-stone-500">
            <span>Mode Aplikator</span>
            <ShieldCheck class="h-4 w-4 text-emerald-700" />
          </div>
          <p class="mt-1 text-xs font-semibold text-stone-800">
            Kontrol Sistem Hivent
          </p>
          <p class="mt-0.5 text-[11px] text-stone-500">
            Moderasi acara, rekber, & akun pengguna.
          </p>
        </div>

        <button
          type="button"
          :disabled="isLoggingOut"
          class="flex w-full items-center justify-center gap-2 rounded-xl border border-stone-200 px-3.5 py-2 text-xs font-semibold text-stone-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 transition-colors"
          @click="logout"
        >
          <LogOut class="h-3.5 w-3.5" />
          {{ isLoggingOut ? "Keluar..." : "Keluar Akun" }}
        </button>
      </div>
    </aside>

    <!-- Main Content Wrapper -->
    <div class="lg:pl-64">
      <header
        class="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-stone-200/80 bg-white/85 px-4 backdrop-blur-md sm:px-6 lg:px-8"
      >
        <div class="flex items-center gap-3">
          <button
            type="button"
            class="rounded-lg border border-stone-200 p-2 text-stone-600 hover:bg-stone-50 lg:hidden"
            aria-label="Buka menu"
            @click="isSidebarOpen = true"
          >
            <Menu class="h-5 w-5" />
          </button>
          <span class="hidden text-sm font-medium text-stone-500 sm:inline">
            Workspace Aplikator Hivent
          </span>
        </div>

        <div class="flex items-center gap-3">
          <NuxtLink
            to="/"
            target="_blank"
            class="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50 transition-colors"
          >
            Lihat Halaman Publik
            <ExternalLink class="h-3.5 w-3.5 text-stone-400" />
          </NuxtLink>

          <div class="hidden h-5 w-px bg-stone-200 sm:block" />

          <div class="flex items-center gap-2.5">
            <div class="hidden text-right md:block">
              <p class="text-xs font-semibold text-stone-900">
                {{ adminUser?.name || "Administrator" }}
              </p>
              <p class="text-[11px] font-medium text-emerald-700">
                Aplikator Utama
              </p>
            </div>
            <div
              class="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-900 ring-1 ring-emerald-800/15"
            >
              {{ adminInitials }}
            </div>
          </div>
        </div>
      </header>

      <main class="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
        <slot />
      </main>
    </div>
  </div>
</template>
