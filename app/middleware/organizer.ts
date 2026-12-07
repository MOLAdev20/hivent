export default defineNuxtRouteMiddleware(async (to) => {
  try {
    const res = await $fetch<{
      user: { id: number; name: string; email: string; role: string } | null;
    }>("/api/auth/me", {
      headers: import.meta.server ? useRequestHeaders(["cookie"]) : undefined,
    });

    const user = res?.user;

    // 1. Belum login -> arahkan ke /login beserta pesan kontekstual
    if (!user) {
      return navigateTo({
        path: "/login",
        query: {
          redirect: to.fullPath,
          message:
            "Silakan masuk terlebih dahulu untuk mengakses halaman tersebut.",
        },
      });
    }

    // 2. Sudah login, tetapi bukan ORGANIZER atau ADMIN -> tampilkan 404 Not Found
    if (user.role !== "ORGANIZER" && user.role !== "ADMIN") {
      return abortNavigation(
        createError({
          statusCode: 404,
          statusMessage: "Halaman Tidak Ditemukan",
          data: {
            description:
              "Halaman yang kamu tuju tidak tersedia atau kamu tidak memiliki izin akses untuk membukanya.",
          },
        }),
      );
    }
  } catch (err: any) {
    // Jika error berasal dari abortNavigation / createError di atas, teruskan
    if (err?.statusCode === 404) {
      throw err;
    }

    return navigateTo({
      path: "/login",
      query: {
        redirect: to.fullPath,
        message:
          "Sesi kamu telah berakhir. Silakan masuk kembali untuk melanjutkan.",
      },
    });
  }
});
