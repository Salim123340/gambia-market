export const LOCALE_COOKIE_NAME = "site_locale";

export type SiteLocale = "en" | "ar";

export function persistLocalePreference(locale: SiteLocale) {
  window.localStorage.setItem(LOCALE_COOKIE_NAME, locale);
  document.cookie = `${LOCALE_COOKIE_NAME}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax`;
}
