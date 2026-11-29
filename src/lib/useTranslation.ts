import { useLocaleContext } from "@/lib/LocaleProvider";

export const useTranslation = () => {
  const { messages } = useLocaleContext();

  const t = (key: string): string => {
    const keys = key.split(".");
    let result: any = messages;

    for (const k of keys) {
      result = result?.[k];
      if (result === undefined) return key;
    }

    return result;
  };

  return { t };
};
