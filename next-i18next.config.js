module.exports = {
  i18n: {
    locales: ["en", "id"],
    defaultLocale: "en",
  },
  // Re-read locale files on each request in dev, so copy edits show up
  // without restarting the dev server.
  reloadOnPrerender: process.env.NODE_ENV === "development",
};
