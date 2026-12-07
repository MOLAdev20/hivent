<script setup lang="ts">
import { ShieldCheck, Menu, X, Sparkles } from "@lucide/vue";

const isMobileMenuOpen = ref(false);
</script>

<template>
  <div
    class="min-h-screen flex flex-col bg-stone-50 text-stone-900 font-sans antialiased"
  >
    <!-- Public Navbar -->
    <header
      class="sticky top-0 z-40 border-b border-stone-200/80 bg-white/90 backdrop-blur-md"
    >
      <div
        class="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8"
      >
        <!-- Brand Logo -->
        <NuxtLink to="/" class="flex items-center gap-2.5">
          <div
            class="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-800 text-white font-bold tracking-tight shadow-xs"
          >
            H
          </div>
          <span class="text-xl font-bold tracking-tight text-stone-900"
            >Hivent</span
          >
        </NuxtLink>

        <!-- Desktop Navigation -->
        <nav
          class="hidden md:flex items-center gap-7 text-sm font-medium text-stone-600"
        >
          <a
            href="#jelajah-event"
            class="hover:text-emerald-800 transition-colors"
          >
            Jelajah Acara
          </a>
          <a
            href="#cara-kerja"
            class="hover:text-emerald-800 transition-colors"
          >
            Sistem Rekber
          </a>
          <NuxtLink
            to="/organizer/events"
            class="hover:text-emerald-800 transition-colors"
          >
            Buat Acara (EO)
          </NuxtLink>
        </nav>

        <!-- Desktop Auth Buttons -->
        <div class="hidden md:flex items-center gap-2.5">
          <NuxtLink
            to="/login"
            class="rounded-xl px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 transition-colors"
          >
            Masuk
          </NuxtLink>
          <NuxtLink
            to="/register"
            class="rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-emerald-900 transition-colors"
          >
            Daftar Sekarang
          </NuxtLink>
        </div>

        <!-- Mobile Menu Button -->
        <button
          type="button"
          class="rounded-lg border border-stone-200 p-2 text-stone-600 hover:bg-stone-50 md:hidden"
          aria-label="Menu"
          @click="isMobileMenuOpen = !isMobileMenuOpen"
        >
          <X v-if="isMobileMenuOpen" class="h-5 w-5" />
          <Menu v-else class="h-5 w-5" />
        </button>
      </div>

      <!-- Mobile Dropdown Menu -->
      <div
        v-if="isMobileMenuOpen"
        class="border-t border-stone-100 bg-white px-4 py-4 space-y-3 md:hidden"
      >
        <div class="flex flex-col space-y-2 text-sm font-medium text-stone-700">
          <a
            href="#jelajah-event"
            class="rounded-lg px-3 py-2 hover:bg-stone-50"
            @click="isMobileMenuOpen = false"
          >
            Jelajah Acara
          </a>
          <a
            href="#cara-kerja"
            class="rounded-lg px-3 py-2 hover:bg-stone-50"
            @click="isMobileMenuOpen = false"
          >
            Sistem Rekber
          </a>
          <NuxtLink
            to="/organizer/events"
            class="rounded-lg px-3 py-2 hover:bg-stone-50"
            @click="isMobileMenuOpen = false"
          >
            Buat Acara (EO)
          </NuxtLink>
        </div>

        <div class="grid grid-cols-2 gap-2 border-t border-stone-100 pt-3">
          <NuxtLink
            to="/login"
            class="rounded-xl border border-stone-200 py-2.5 text-center text-xs font-semibold text-stone-800 hover:bg-stone-50"
          >
            Masuk
          </NuxtLink>
          <NuxtLink
            to="/register"
            class="rounded-xl bg-emerald-800 py-2.5 text-center text-xs font-semibold text-white hover:bg-emerald-900"
          >
            Daftar
          </NuxtLink>
        </div>
      </div>
    </header>

    <!-- Main Page Content -->
    <main class="flex-1">
      <slot />
    </main>

    <!-- Public Footer -->
    <footer class="border-t border-stone-200 bg-white">
      <div
        class="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8"
      >
        <div class="space-y-1.5">
          <div class="flex items-center gap-2">
            <div
              class="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-800 text-xs font-bold text-white"
            >
              H
            </div>
            <span class="text-base font-bold tracking-tight text-stone-900"
              >Hivent</span
            >
          </div>
          <p class="text-xs text-stone-500">
            Platform ticketing acara dengan perlindungan rekening bersama
            (escrow) terpercaya.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-6 text-xs text-stone-500">
          <span
            class="inline-flex items-center gap-1.5 font-medium text-emerald-800"
          >
            <ShieldCheck class="h-4 w-4" />
            Dana Tiket 100% Terlindungi Rekber
          </span>
          <span>© 2026 Hivent Indonesia</span>
        </div>
      </div>
    </footer>
  </div>
</template>
