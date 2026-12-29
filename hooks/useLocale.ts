"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import {
  type LocaleMode,
  readStoredLocale,
  writeStoredLocale,
} from "@/engine/storage";

const LOCALE_CHANGE_EVENT = "cyber-explorer:locale-change";

function subscribeLocale(callback: () => void) {
  window.addEventListener(LOCALE_CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(LOCALE_CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getLocaleSnapshot(): LocaleMode {
  return readStoredLocale() ?? "id";
}

function getServerLocaleSnapshot(): LocaleMode {
  return "id";
}

export function useLocale() {
  const locale = useSyncExternalStore(
    subscribeLocale,
    getLocaleSnapshot,
    getServerLocaleSnapshot
  );

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: LocaleMode) => {
    document.documentElement.lang = next;
    writeStoredLocale(next);
    window.dispatchEvent(new Event(LOCALE_CHANGE_EVENT));
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === "id" ? "en" : "id");
  }, [locale, setLocale]);

  return { locale, setLocale, toggleLocale };
}
