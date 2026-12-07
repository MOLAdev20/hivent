<script setup lang="ts">
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  Globe,
  Ticket,
  Plus,
  Trash2,
  AlertCircle,
  Loader2,
  Send,
  FileEdit,
  Check,
} from "@lucide/vue";
import { EVENT_CATEGORIES, type EventCategory } from "#shared/constants/event";

definePageMeta({
  layout: "organizer",
  middleware: "organizer",
});

interface TicketForm {
  name: string;
  price: number;
  quota: number;
  maxPurchase: number;
  saleStart: string;
  saleEnd: string;
}

const currentStep = ref(1);
const transitionName = ref<"slide-next" | "slide-prev">("slide-next");

const steps = [
  {
    number: 1,
    title: "Informasi Dasar",
    subtitle: "Judul, kategori & detail acara",
  },
  {
    number: 2,
    title: "Jadwal & Lokasi",
    subtitle: "Waktu & tempat pelaksanaan",
  },
  {
    number: 3,
    title: "Tiket & Kuota",
    subtitle: "Harga & jumlah tiket dijual",
  },
];

const form = reactive({
  title: "",
  category: "music" as EventCategory,
  description: "",
  contactInfo: "",
  startDatetime: "",
  endDatetime: "",
  locationType: "offline" as "offline" | "online",
  venueName: "",
  city: "",
  address: "",
  mapsUrl: "",
  tickets: [
    {
      name: "Regular",
      price: 50000,
      quota: 100,
      maxPurchase: 4,
      saleStart: "",
      saleEnd: "",
    },
  ] as TicketForm[],
});

const isSubmitting = ref(false);
const errorMessage = ref("");

// Validasi per step sebelum pindah ke step berikutnya
const validateStep = (step: number): boolean => {
  errorMessage.value = "";

  if (step === 1) {
    if (!form.title.trim()) {
      errorMessage.value = "Judul acara wajib diisi terlebih dahulu.";
      return false;
    }
    const plainDescription = form.description.replace(/<[^>]*>/g, "").trim();
    if (!plainDescription) {
      errorMessage.value = "Deskripsi & syarat ketentuan acara wajib diisi.";
      return false;
    }
    if (!form.contactInfo.trim()) {
      errorMessage.value = "Kontak panitia (WhatsApp / Email) wajib diisi.";
      return false;
    }
  }

  if (step === 2) {
    if (!form.startDatetime || !form.endDatetime) {
      errorMessage.value = "Waktu mulai dan waktu selesai acara wajib diisi.";
      return false;
    }
    if (new Date(form.endDatetime) <= new Date(form.startDatetime)) {
      errorMessage.value =
        "Waktu selesai acara harus lebih akhir dari waktu mulai.";
      return false;
    }
  }

  if (step === 3) {
    if (form.tickets.some((t) => !t.name.trim() || t.quota < 1)) {
      errorMessage.value =
        "Pastikan setiap kategori tiket memiliki nama dan kuota minimal 1.";
      return false;
    }
  }

  return true;
};

const nextStep = () => {
  if (!validateStep(currentStep.value)) return;
  if (currentStep.value < steps.length) {
    transitionName.value = "slide-next";
    currentStep.value++;
  }
};

const prevStep = () => {
  errorMessage.value = "";
  if (currentStep.value > 1) {
    transitionName.value = "slide-prev";
    currentStep.value--;
  }
};

const goToStep = (target: number) => {
  if (target === currentStep.value) return;
  if (target > currentStep.value) {
    // Validasi berurutan jika melompat maju
    for (let s = currentStep.value; s < target; s++) {
      if (!validateStep(s)) return;
    }
    transitionName.value = "slide-next";
  } else {
    errorMessage.value = "";
    transitionName.value = "slide-prev";
  }
  currentStep.value = target;
};

const addTicketType = () => {
  form.tickets.push({
    name: "",
    price: 0,
    quota: 50,
    maxPurchase: 4,
    saleStart: "",
    saleEnd: "",
  });
};

const removeTicketType = (index: number) => {
  if (form.tickets.length > 1) {
    form.tickets.splice(index, 1);
  }
};

const submitEvent = async (targetStatus: "draft" | "published") => {
  if (!validateStep(1) || !validateStep(2) || !validateStep(3)) return;

  isSubmitting.value = true;

  try {
    await $fetch("/api/organizer/events", {
      method: "POST",
      body: {
        ...form,
        status: targetStatus,
      },
    });

    await navigateTo("/organizer/events");
  } catch (err: any) {
    errorMessage.value =
      err?.data?.statusMessage ||
      err?.message ||
      "Terjadi kesalahan saat menyimpan acara.";
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <div class="mx-auto max-w-3xl pb-16">
    <!-- Top Header -->
    <div class="mb-6">
      <NuxtLink
        to="/organizer/events"
        class="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-stone-900 transition-colors"
      >
        <ArrowLeft class="h-4 w-4" />
        Kembali ke Acara Saya
      </NuxtLink>
      <h1 class="mt-2 text-2xl font-bold tracking-tight text-stone-900">
        Buat Acara Baru
      </h1>
      <p class="mt-1 text-sm text-stone-500">
        Lengkapi tahapan berikut untuk menerbitkan acara dan mulai menjual tiket
        di Hivent.
      </p>
    </div>

    <!-- Stepper Indicator -->
    <nav
      aria-label="Progress"
      class="mb-7 rounded-2xl border border-stone-200/90 bg-white p-4 sm:px-6"
    >
      <ol class="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <li
          v-for="step in steps"
          :key="step.number"
          class="flex items-center gap-3 cursor-pointer group"
          @click="goToStep(step.number)"
        >
          <!-- Step Circle -->
          <div
            :class="[
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-all duration-200',
              currentStep > step.number
                ? 'bg-emerald-800 text-white'
                : currentStep === step.number
                  ? 'bg-emerald-900/10 text-emerald-900 ring-2 ring-emerald-800'
                  : 'bg-stone-100 text-stone-400 group-hover:bg-stone-200/70',
            ]"
          >
            <Check
              v-if="currentStep > step.number"
              class="h-4 w-4"
              :stroke-width="2.5"
            />
            <span v-else>{{ step.number }}</span>
          </div>

          <!-- Step Text -->
          <div class="min-w-0">
            <p
              :class="[
                'truncate text-xs font-bold transition-colors',
                currentStep >= step.number
                  ? 'text-stone-900'
                  : 'text-stone-400',
              ]"
            >
              {{ step.title }}
            </p>
            <p class="truncate text-[11px] text-stone-500">
              {{ step.subtitle }}
            </p>
          </div>
        </li>
      </ol>

      <!-- Progress Bar -->
      <div class="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
        <div
          class="h-full rounded-full bg-emerald-800 transition-all duration-300 ease-out"
          :style="{ width: `${(currentStep / steps.length) * 100}%` }"
        />
      </div>
    </nav>

    <!-- Error Alert -->
    <div
      v-if="errorMessage"
      class="mb-5 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
    >
      <AlertCircle class="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
      <p>{{ errorMessage }}</p>
    </div>

    <!-- Animated Step Container -->
    <div
      class="overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-xs"
    >
      <Transition :name="transitionName" mode="out-in">
        <!-- STEP 1: Informasi Dasar -->
        <div
          v-if="currentStep === 1"
          key="step-1"
          class="flex flex-col gap-5 p-6 sm:p-8"
        >
          <div class="border-b border-stone-100 pb-4">
            <span
              class="text-[11px] font-bold uppercase tracking-wider text-emerald-800"
              >Langkah 1 dari 3</span
            >
            <h2 class="mt-0.5 text-lg font-bold text-stone-900">
              Informasi Dasar Acara
            </h2>
          </div>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div class="flex flex-col gap-1.5 sm:col-span-2">
              <label class="text-xs font-semibold text-stone-700">
                Judul Acara <span class="text-rose-600">*</span>
              </label>
              <input
                v-model="form.title"
                type="text"
                placeholder="Contoh: Senja Akustik Tangerang Vol. 4"
                class="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              />
            </div>

            <div class="flex flex-col gap-1.5">
              <label class="text-xs font-semibold text-stone-700">
                Kategori <span class="text-rose-600">*</span>
              </label>
              <select
                v-model="form.category"
                class="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              >
                <option
                  v-for="cat in EVENT_CATEGORIES"
                  :key="cat.value"
                  :value="cat.value"
                >
                  {{ cat.label }}
                </option>
              </select>
            </div>
          </div>

          <!-- Rich Text Editor -->
          <div class="flex flex-col gap-1.5">
            <label class="text-xs font-semibold text-stone-700">
              Deskripsi & Syarat Ketentuan Acara
              <span class="text-rose-600">*</span>
            </label>
            <RichTextEditor
              v-model="form.description"
              placeholder="Tuliskan detail acara, rundown, fasilitas, serta syarat & ketentuan peserta..."
            />
          </div>

          <!-- Kontak Panitia -->
          <div class="flex flex-col gap-1.5">
            <label class="text-xs font-semibold text-stone-700">
              Kontak Panitia (WhatsApp / Email)
              <span class="text-rose-600">*</span>
            </label>
            <input
              v-model="form.contactInfo"
              type="text"
              placeholder="Contoh: 0812-3456-7890 atau halo@eo.id"
              class="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
            />
            <p class="text-[11px] text-stone-500">
              Ditampilkan pada e-ticket pembeli setelah pembayaran lunas untuk
              koordinasi hari-H acara.
            </p>
          </div>
        </div>

        <!-- STEP 2: Jadwal & Lokasi -->
        <div
          v-else-if="currentStep === 2"
          key="step-2"
          class="flex flex-col gap-5 p-6 sm:p-8"
        >
          <div class="border-b border-stone-100 pb-4">
            <span
              class="text-[11px] font-bold uppercase tracking-wider text-emerald-800"
              >Langkah 2 dari 3</span
            >
            <h2 class="mt-0.5 text-lg font-bold text-stone-900">
              Jadwal & Lokasi Penyelenggaraan
            </h2>
          </div>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div class="flex flex-col gap-1.5">
              <label class="text-xs font-semibold text-stone-700">
                Waktu Mulai <span class="text-rose-600">*</span>
              </label>
              <input
                v-model="form.startDatetime"
                type="datetime-local"
                class="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              />
            </div>

            <div class="flex flex-col gap-1.5">
              <label class="text-xs font-semibold text-stone-700">
                Waktu Selesai <span class="text-rose-600">*</span>
              </label>
              <input
                v-model="form.endDatetime"
                type="datetime-local"
                class="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              />
            </div>
          </div>

          <!-- Segmented Control Format Acara -->
          <div class="flex flex-col gap-2">
            <label class="text-xs font-semibold text-stone-700"
              >Format Acara</label
            >
            <div
              class="inline-flex w-full max-w-sm rounded-xl bg-stone-100 p-1"
            >
              <button
                type="button"
                :class="[
                  'flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition-all',
                  form.locationType === 'offline'
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-500 hover:text-stone-800',
                ]"
                @click="form.locationType = 'offline'"
              >
                <MapPin class="h-3.5 w-3.5 text-emerald-800" />
                Offline (Lokasi)
              </button>

              <button
                type="button"
                :class="[
                  'flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition-all',
                  form.locationType === 'online'
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-500 hover:text-stone-800',
                ]"
                @click="form.locationType = 'online'"
              >
                <Globe class="h-3.5 w-3.5 text-emerald-800" />
                Online (Daring)
              </button>
            </div>
          </div>

          <!-- Input Lokasi Offline -->
          <div
            v-if="form.locationType === 'offline'"
            class="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <div class="flex flex-col gap-1.5">
              <label class="text-xs font-semibold text-stone-700"
                >Nama Tempat / Venue</label
              >
              <input
                v-model="form.venueName"
                type="text"
                placeholder="Contoh: Taman Kota 2 BSD"
                class="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              />
            </div>

            <div class="flex flex-col gap-1.5">
              <label class="text-xs font-semibold text-stone-700"
                >Kota / Kabupaten</label
              >
              <input
                v-model="form.city"
                type="text"
                placeholder="Contoh: Tangerang Selatan"
                class="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              />
            </div>

            <div class="flex flex-col gap-1.5 sm:col-span-2">
              <label class="text-xs font-semibold text-stone-700"
                >Alamat Lengkap</label
              >
              <input
                v-model="form.address"
                type="text"
                placeholder="Jl. Letnan Sutopo, Ciater, Kec. Serpong..."
                class="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              />
            </div>

            <div class="flex flex-col gap-1.5 sm:col-span-2">
              <label class="text-xs font-semibold text-stone-700"
                >Tautan Google Maps</label
              >
              <input
                v-model="form.mapsUrl"
                type="url"
                placeholder="https://maps.google.com/..."
                class="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              />
            </div>
          </div>

          <!-- Input Lokasi Online -->
          <div v-else class="flex flex-col gap-1.5">
            <label class="text-xs font-semibold text-stone-700"
              >Platform / Keterangan Akses</label
            >
            <input
              v-model="form.venueName"
              type="text"
              placeholder="Contoh: Zoom Live Interactive (Link dikirim di e-ticket)"
              class="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
            />
          </div>
        </div>

        <!-- STEP 3: Kategori & Kuota Tiket -->
        <div
          v-else-if="currentStep === 3"
          key="step-3"
          class="flex flex-col gap-5 p-6 sm:p-8"
        >
          <div
            class="flex flex-col gap-3 border-b border-stone-100 pb-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <span
                class="text-[11px] font-bold uppercase tracking-wider text-emerald-800"
                >Langkah 3 dari 3</span
              >
              <h2 class="mt-0.5 text-lg font-bold text-stone-900">
                Kategori & Kuota Tiket
              </h2>
            </div>

            <button
              type="button"
              class="inline-flex items-center gap-1.5 self-start rounded-xl border border-emerald-800/25 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 transition-colors sm:self-auto"
              @click="addTicketType"
            >
              <Plus class="h-3.5 w-3.5" />
              Tambah Kategori Tiket
            </button>
          </div>

          <div class="flex flex-col gap-4">
            <div
              v-for="(ticket, index) in form.tickets"
              :key="index"
              class="flex flex-col gap-4 rounded-xl border border-stone-200 bg-stone-50/70 p-4"
            >
              <div
                class="flex items-center justify-between border-b border-stone-200/70 pb-2.5"
              >
                <div class="flex items-center gap-2">
                  <Ticket class="h-4 w-4 text-emerald-800" />
                  <span class="text-xs font-bold text-stone-800"
                    >Kategori Tiket #{{ index + 1 }}</span
                  >
                </div>
                <button
                  v-if="form.tickets.length > 1"
                  type="button"
                  class="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-800"
                  @click="removeTicketType(index)"
                >
                  <Trash2 class="h-3.5 w-3.5" />
                  Hapus
                </button>
              </div>

              <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
                <div class="flex flex-col gap-1 sm:col-span-5">
                  <label class="text-xs font-semibold text-stone-700">
                    Nama Tiket <span class="text-rose-600">*</span>
                  </label>
                  <input
                    v-model="ticket.name"
                    type="text"
                    placeholder="Early Bird / Regular / VIP"
                    class="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none"
                  />
                </div>

                <div class="flex flex-col gap-1 sm:col-span-3">
                  <label class="text-xs font-semibold text-stone-700"
                    >Harga (Rp)</label
                  >
                  <input
                    v-model.number="ticket.price"
                    type="number"
                    min="0"
                    step="1000"
                    class="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none"
                  />
                </div>

                <div class="flex flex-col gap-1 sm:col-span-2">
                  <label class="text-xs font-semibold text-stone-700">
                    Kuota <span class="text-rose-600">*</span>
                  </label>
                  <input
                    v-model.number="ticket.quota"
                    type="number"
                    min="1"
                    class="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none"
                  />
                </div>

                <div class="flex flex-col gap-1 sm:col-span-2">
                  <label class="text-xs font-semibold text-stone-700"
                    >Maks/Order</label
                  >
                  <input
                    v-model.number="ticket.maxPurchase"
                    type="number"
                    min="1"
                    class="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </Transition>

      <!-- Bottom Wizard Navigation Bar -->
      <div
        class="flex flex-col-reverse gap-3 border-t border-stone-100 bg-stone-50/60 px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8"
      >
        <!-- Left: Back Button -->
        <div>
          <button
            v-if="currentStep > 1"
            type="button"
            :disabled="isSubmitting"
            class="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50 transition-colors sm:w-auto"
            @click="prevStep"
          >
            <ArrowLeft class="h-4 w-4" />
            Sebelumnya
          </button>
        </div>

        <!-- Right: Next or Submit Buttons -->
        <div class="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <button
            v-if="currentStep < steps.length"
            type="button"
            class="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-6 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-900 transition-colors sm:w-auto"
            @click="nextStep"
          >
            Selanjutnya
            <ArrowRight class="h-4 w-4" />
          </button>

          <template v-else>
            <button
              type="button"
              :disabled="isSubmitting"
              class="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50 transition-colors sm:w-auto"
              @click="submitEvent('draft')"
            >
              <FileEdit class="h-4 w-4" />
              Simpan Draft
            </button>

            <button
              type="button"
              :disabled="isSubmitting"
              class="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-6 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-900 disabled:opacity-50 transition-colors sm:w-auto"
              @click="submitEvent('published')"
            >
              <Loader2 v-if="isSubmitting" class="h-4 w-4 animate-spin" />
              <Send v-else class="h-4 w-4" />
              {{ isSubmitting ? "Menyimpan..." : "Publikasikan Acara" }}
            </button>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Animasi geser + fade saat maju ke step berikutnya */
.slide-next-enter-active,
.slide-next-leave-active,
.slide-prev-enter-active,
.slide-prev-leave-active {
  transition: all 0.26s cubic-bezier(0.22, 1, 0.36, 1);
}

.slide-next-enter-from {
  opacity: 0;
  transform: translateX(28px);
}
.slide-next-leave-to {
  opacity: 0;
  transform: translateX(-28px);
}

/* Animasi geser + fade saat kembali ke step sebelumnya */
.slide-prev-enter-from {
  opacity: 0;
  transform: translateX(-28px);
}
.slide-prev-leave-to {
  opacity: 0;
  transform: translateX(28px);
}
</style>
