import type { AuthUser, LoginPayload, RegisterPayload } from "~/types/auth";

export function useAuth() {
  const user = useState<AuthUser | null>("auth_user", () => null);
  const isLoading = ref(false);
  const errorMessage = ref<string | null>(null);

  async function fetchUser() {
    try {
      const headers = import.meta.server
        ? useRequestHeaders(["cookie"])
        : undefined;
      const data = await $fetch<{ user: AuthUser | null }>("/api/auth/me", {
        headers,
      });
      user.value = data.user;
    } catch {
      user.value = null;
    }
  }

  const register = async (
    payload: {
      name: string;
      email: string;
      password: string;
      phone?: string;
      role?: "ATTENDEE" | "ORGANIZER";
    },
    redirectTo?: string,
  ) => {
    isLoading.value = true;
    errorMessage.value = "";

    try {
      const res = await $fetch<any>("/api/auth/register", {
        method: "POST",
        body: payload,
      });

      const createdUser = res?.user ?? res?.data;

      // 1. Jika mendaftar dari halaman acara (?redirect=/events/...)
      if (redirectTo) {
        await navigateTo(redirectTo);
        return;
      }

      // 2. Redirect otomatis sesuai role yang dipilih saat daftar
      if (createdUser?.role === "ORGANIZER" || createdUser?.role === "ADMIN") {
        await navigateTo("/organizer/events");
      } else {
        await navigateTo("/");
      }
    } catch (err: any) {
      errorMessage.value =
        err?.data?.statusMessage || err?.data?.message || "Pendaftaran gagal.";
    } finally {
      isLoading.value = false;
    }
  };

  const login = async (
    payload: { email: string; password: string },
    redirectTo?: string,
  ) => {
    isLoading.value = true;
    errorMessage.value = "";

    try {
      const res = await $fetch<any>("/api/auth/login", {
        method: "POST",
        body: payload,
      });

      // Sesuaikan dengan state user di useAuth lo (jika ada)
      const loggedInUser = res?.user ?? res?.data;

      // 1. Jika ada parameter ?redirect=... (misal dari halaman event atau middleware)
      if (redirectTo) {
        await navigateTo(redirectTo);
        return;
      }

      // 2. Default redirect berdasarkan role dari database
      if (redirectTo) {
        await navigateTo(redirectTo);
      } else if (
        loggedInUser?.role === "ORGANIZER" ||
        loggedInUser?.role === "ADMIN"
      ) {
        await navigateTo("/organizer/events");
      } else {
        await navigateTo("/explore");
      }
    } catch (err: any) {
      errorMessage.value =
        err?.data?.statusMessage ||
        err?.data?.message ||
        "Email atau password salah.";
    } finally {
      isLoading.value = false;
    }
  };

  const logout = async () => {
    isLoading.value = true;
    try {
      await $fetch("/api/auth/logout", { method: "POST" });

      // Bersihkan cache state user jika ada (misal useState('auth_user'))
      const userState = useState("auth_user");
      userState.value = null;

      await navigateTo("/login");
    } finally {
      isLoading.value = false;
    }
  };

  // Pastikan `logout` ikut di-return dari useAuth()

  return {
    user,
    isLoading,
    errorMessage,
    fetchUser,
    register,
    login,
    logout,
  };
}
