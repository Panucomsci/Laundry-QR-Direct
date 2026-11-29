"use client";

import React, { createContext, useContext, useState } from "react";
import en from "@/locales/en.json";
import th from "@/locales/th.json";

type Locale = "en" | "th";
type Messages = typeof th;

interface LocaleContextType {
  locale: Locale;
  messages: Messages;
  setLocale: (locale: Locale) => void;
}

const LocaleContext = createContext<LocaleContextType | undefined>(undefined);

export const LocaleProvider = ({ children }: { children: React.ReactNode }) => {
  const [locale, setLocale] = useState<Locale>("th");
  const messages = locale === "th" ? th : en;

  return (
    <LocaleContext.Provider value={{ locale, messages, setLocale }}>
      {children}
    </LocaleContext.Provider>
  );
};

export const useLocaleContext = () => {
  const context = useContext(LocaleContext);
  if (!context)
    throw new Error("useLocaleContext must be used inside LocaleProvider");
  return context;
};
