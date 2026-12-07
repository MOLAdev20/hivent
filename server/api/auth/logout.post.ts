export default defineEventHandler((event) => {
  deleteCookie(event, "auth_token", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });

  return {
    success: true,
    message: "Berhasil keluar dari akun.",
  };
});
