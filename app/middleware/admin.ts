export default defineNuxtRouteMiddleware(async (to) => {
  const headers = useRequestHeaders(["cookie"]);

  const { data } = await useFetch<{
    user: { id: number; name: string; email: string; role: string } | null;
  }>("/api/auth/me", {
    headers,
  });

  const user = data.value?.user;

  if (!user) {
    return navigateTo(`/login?redirect=${encodeURIComponent(to.fullPath)}`);
  }

  if (user.role !== "ADMIN") {
    return navigateTo("/");
  }
});
