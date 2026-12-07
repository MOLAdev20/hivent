export default defineNuxtRouteMiddleware(async (to) => {
  try {
    const res = await $fetch<{
      user: { id: number; name: string; email: string; role: string } | null;
    }>("/api/auth/me", {
      headers: import.meta.server ? useRequestHeaders(["cookie"]) : undefined,
    });

    if (!res?.user) {
      return navigateTo({
        path: "/login",
        query: {
          redirect: to.fullPath,
          message: "Silakan masuk ke akunmu untuk membuka aplikasi Hivent.",
        },
      });
    }
  } catch {
    return navigateTo("/login");
  }
});
