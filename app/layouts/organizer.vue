<script setup lang="ts">
import {
  LayoutDashboard,
  CalendarDays,
  QrCode,
  Wallet,
  Settings,
  Menu,
  X,
  ExternalLink,
  ArrowRight,
  LogOut,
  ChevronDown,
  User,
} from "@lucide/vue";

const isSidebarOpen = ref(false);
const isProfileMenuOpen = ref(false);
const profileMenuRef = ref<HTMLElement | null>(null);
const route = useRoute();
const { logout, isLoading: isLoggingOut } = useAuth();

// Ambil data profil EO yang sedang login
const { data: authData } = await useFetch<{
  user: { id: number; name: string; email: string; role: string } | null;
}>("/api/auth/me");

const currentUser = computed(() => authData.value?.user);

const userInitials = computed(() => {
  const name = currentUser.value?.name || "EO";
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("");
});

const navigation = [
  { name: "Ringkasan", href: "/organizer", icon: LayoutDashboard },
  { name: "Acara Saya", href: "/organizer/events", icon: CalendarDays },
  { name: "Check-in & Peserta", href: "/organizer/attendees", icon: QrCode },
  { name: "Saldo & Pencairan", href: "/organizer/finance", icon: Wallet },
  { name: "Pengaturan EO", href: "/organizer/settings", icon: Settings },
];

const isActive = (href: string) => {
  if (href === "/organizer") return route.path === "/organizer";
  return route.path.startsWith(href);
};

const handleClickOutside = (e: MouseEvent) => {
  if (
    profileMenuRef.value &&
    !profileMenuRef.value.contains(e.target as Node)
  ) {
    isProfileMenuOpen.value = false;
  }
};

const handleLogout = async () => {
  isProfileMenuOpen.value = false;
  isSidebarOpen.value = false;
  await logout();
};

onMounted(() => document.addEventListener("click", handleClickOutside));
onUnmounted(() => document.removeEventListener("click", handleClickOutside));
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
        <NuxtLink to="/organizer/events" class="flex items-center gap-2.5">
          <div
            class="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-800 text-white font-bold tracking-tight"
          >
            H
          </div>
          <div class="flex items-baseline gap-1.5">
            <span class="text-lg font-bold tracking-tight text-stone-900"
              >Hivent</span
            >
            <span
              class="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-stone-600"
            >
              Studio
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

      <!-- Navigation Links -->
      <nav class="flex-1 space-y-1 px-3 py-5">
        <NuxtLink
          v-for="item in navigation"
          :key="item.name"
          :to="item.href"
          :class="[
            'group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
            isActive(item.href)
              ? 'bg-emerald-900/5 text-emerald-900 font-semibold'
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
      </nav>

      <!-- Bottom Sidebar: Escrow Card & Logout Button -->
      <div class="space-y-3 border-t border-stone-100 p-4">
        <div class="rounded-xl border border-stone-200/80 bg-stone-50 p-3.5">
          <div class="flex items-center justify-between text-xs text-stone-500">
            <span>Dana Rekber Tertahan</span>
            <span class="inline-block h-2 w-2 rounded-full bg-amber-500" />
          </div>
          <p class="mt-1 text-base font-bold text-stone-900">Rp 0</p>
          <NuxtLink
            to="/organizer/finance"
            class="mt-2 inline-flex items-center gap-1 text-xs font-medium text-emerald-800 hover:text-emerald-950"
          >
            Lihat rincian pencairan
            <ArrowRight class="h-3.5 w-3.5" />
          </NuxtLink>
        </div>

        <button
          type="button"
          :disabled="isLoggingOut"
          class="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50 transition-colors"
          @click="handleLogout"
        >
          <LogOut class="h-4 w-4" />
          {{ isLoggingOut ? "Keluar..." : "Keluar dari Akun" }}
        </button>
      </div>
    </aside>

    <!-- Main Content Wrapper -->
    <div class="lg:pl-64">
      <!-- Topbar -->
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
            Workspace Penyelenggara
          </span>
        </div>

        <!-- Right Topbar Actions -->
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

          <!-- Organizer Profile Dropdown -->
          <div ref="profileMenuRef" class="relative">
            <button
              type="button"
              class="flex items-center gap-2.5 rounded-xl p-1.5 hover:bg-stone-100/80 transition-colors"
              @click.stop="isProfileMenuOpen = !isProfileMenuOpen"
            >
              <div class="hidden text-right md:block">
                <p class="text-xs font-semibold text-stone-900">
                  {{ currentUser?.name || "Event Organizer" }}
                </p>
                <p class="text-[11px] font-medium text-emerald-700">
                  Organizer
                </p>
              </div>
              <div
                class="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-900 ring-1 ring-emerald-800/15"
              >
                {{ userInitials }}
              </div>
              <ChevronDown class="h-4 w-4 text-stone-400" />
            </button>

            <Transition
              enter-active-class="transition duration-150 ease-out"
              enter-from-class="opacity-0 scale-95 -translate-y-1"
              enter-to-class="opacity-100 scale-100 translate-y-0"
              leave-active-class="transition duration-100 ease-in"
              leave-from-class="opacity-100 scale-100 translate-y-0"
              leave-to-class="opacity-0 scale-95 -translate-y-1"
            >
              <div
                v-if="isProfileMenuOpen"
                class="absolute right-0 z-40 mt-2 w-56 origin-top-right divide-y divide-stone-100 rounded-2xl border border-stone-200 bg-white p-1.5 shadow-lg ring-1 ring-stone-900/5"
              >
                <div class="px-3 py-2">
                  <p class="truncate text-xs font-bold text-stone-900">
                    {{ currentUser?.name || "Event Organizer" }}
                  </p>
                  <p class="truncate text-[11px] text-stone-500">
                    {{ currentUser?.email || "" }}
                  </p>
                </div>

                <div class="py-1">
                  <NuxtLink
                    to="/organizer/settings"
                    class="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100 transition-colors"
                    @click="isProfileMenuOpen = false"
                  >
                    <User class="h-4 w-4 text-stone-400" />
                    Pengaturan Akun EO
                  </NuxtLink>
                </div>

                <div class="py-1">
                  <button
                    type="button"
                    :disabled="isLoggingOut"
                    class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                    @click="handleLogout"
                  >
                    <LogOut class="h-4 w-4" />
                    {{ isLoggingOut ? "Sedang keluar..." : "Keluar" }}
                  </button>
                </div>
              </div>
            </Transition>
          </div>
        </div>
      </header>

      <!-- Page Content -->
      <main class="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
        <slot />
      </main>
    </div>
  </div>
</template>
