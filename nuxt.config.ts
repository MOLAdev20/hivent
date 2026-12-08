// https://nuxt.com/docs/api/configuration/nuxt-config
const isProduction = process.env.MIDTRANS_IS_PRODUCTION === "true";
const midtransClientKey = (process.env.MIDTRANS_CLIENT_KEY || "").trim();

export default defineNuxtConfig({
  modules: ["@nuxtjs/tailwindcss"],
  compatibilityDate: "2025-07-15",
  devtools: { enabled: true },

  // Izinkan domain Cloudflare Tunnel masuk ke dev server
  vite: {
    server: {
      allowedHosts: [".trycloudflare.com"],
    },
  },

  runtimeConfig: {
    midtransServerKey: (process.env.MIDTRANS_SERVER_KEY || "").trim(),
    midtransIsProduction: isProduction,
    public: {
      midtransClientKey,
      midtransIsProduction: isProduction,
    },
  },

  app: {
    head: {
      script: [
        {
          src: isProduction
            ? "https://app.midtrans.com/snap/snap.js"
            : "https://app.sandbox.midtrans.com/snap/snap.js",
          "data-client-key": midtransClientKey,
        },
      ],
    },
  },
});
