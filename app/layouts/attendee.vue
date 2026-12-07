<script setup lang="ts">
import { Compass, Ticket, ReceiptText, User, ShieldCheck } from "@lucide/vue";

const route = useRoute();

const navItems = [
  { name: "Jelajah", href: "/explore", icon: Compass },
  { name: "Tiketku", href: "/my-tickets", icon: Ticket },
  { name: "Transaksi", href: "/transactions", icon: ReceiptText },
  { name: "Akun", href: "/account", icon: User },
];

const isActive = (href: string) => {
  return route.path === href || route.path.startsWith(`${href}/`);
};
</script>

<template>
  <div
    class="min-h-screen bg-stone-200/70 text-stone-900 font-sans antialiased flex justify-center"
  >
    <!-- Mobile App Shell Container -->
    <div
      class="relative flex min-h-screen w-full max-w-lg flex-col bg-stone-50 shadow-xl ring-1 ring-stone-900/5"
    >
      <!-- Top Android-Style App Bar -->
      <header
        class="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-stone-200/80 bg-white/95 px-4 backdrop-blur-md"
      >
        <NuxtLink to="/explore" class="flex items-center gap-2">
          <div
            class="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-800 text-sm font-bold text-white shadow-xs"
          >
            H
          </div>
          <span class="text-base font-bold tracking-tight text-stone-900"
            >Hivent</span
          >
        </NuxtLink>

        <div
          class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-700/15"
        >
          <ShieldCheck class="h-3.5 w-3.5 text-emerald-700" />
          <span>Rekber Aktif</span>
        </div>
      </header>

      <!-- Scrollable Main App Content -->
      <main class="flex-1 pb-24">
        <slot />
      </main>

      <!-- Bottom Navigation Bar (Sticky Bottom) -->
      <nav
        class="fixed bottom-0 z-40 w-full max-w-lg border-t border-stone-200/90 bg-white/95 backdrop-blur-md"
      >
        <div class="grid h-16 grid-cols-4 items-center px-2">
          <NuxtLink
            v-for="item in navItems"
            :key="item.name"
            :to="item.href"
            class="flex flex-col items-center justify-center gap-1 py-1.5 transition-colors"
          >
            <div
              :class="[
                'flex h-7 w-12 items-center justify-center rounded-full transition-colors',
                isActive(item.href)
                  ? 'bg-emerald-800/12 text-emerald-800'
                  : 'text-stone-400',
              ]"
            >
              <component
                :is="item.icon"
                class="h-4.5 w-4.5"
                :stroke-width="isActive(item.href) ? 2.2 : 1.8"
              />
            </div>
            <span
              :class="[
                'text-[11px] tracking-tight',
                isActive(item.href)
                  ? 'font-bold text-emerald-900'
                  : 'font-medium text-stone-500',
              ]"
            >
              {{ item.name }}
            </span>
          </NuxtLink>
        </div>
      </nav>
    </div>
  </div>
</template>
