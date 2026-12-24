"use client";

import { useEffect } from "react";
import type { SiteLocale } from "@/lib/locale";
import { persistLocalePreference } from "@/lib/locale-preference";
import { translate } from "@/lib/translations";

type UiTranslatorProps = {
  locale: SiteLocale;
};

const originalText = new WeakMap<Text, string>();
const originalAttributes = new WeakMap<Element, Map<string, string>>();

function translateAttributes(element: Element, locale: SiteLocale) {
  const attributes = ["placeholder", "aria-label", "title"];
  let stored = originalAttributes.get(element);
  if (!stored) {
    stored = new Map();
    originalAttributes.set(element, stored);
  }

  attributes.forEach((attribute) => {
    const current = element.getAttribute(attribute);
    if (current === null) return;
    if (!stored.has(attribute)) stored.set(attribute, current);
    const source = stored.get(attribute)!;
    element.setAttribute(
      attribute,
      translate(locale, source),
    );
  });
}

function translateDynamicText(source: string, locale: SiteLocale) {
  if (locale !== "ar") return source;

  const countMatch = source.match(/^(\d+) (listing|shown|submitted)s?$/);
  if (countMatch) {
    const count = Number(countMatch[1]);
    const type = countMatch[2];
    if (type === "listing") {
      if (count === 1) return "إعلان واحد";
      if (count === 2) return "إعلانان";
      return `${count} إعلانات`;
    }
    if (type === "shown") return `${count} معروض`;
    return `${count} مرسل`;
  }

  const timeMatch = source.match(
    /^(\d+) (minute|hour|day)s? ago$/,
  );
  if (timeMatch) {
    const count = Number(timeMatch[1]);
    const unit = timeMatch[2];
    if (unit === "minute") {
      if (count === 1) return "منذ دقيقة";
      if (count === 2) return "منذ دقيقتين";
      return `منذ ${count} دقائق`;
    }
    if (unit === "hour") {
      if (count === 1) return "منذ ساعة";
      if (count === 2) return "منذ ساعتين";
      return `منذ ${count} ساعات`;
    }
    if (count === 1) return "منذ يوم";
    if (count === 2) return "منذ يومين";
    return `منذ ${count} أيام`;
  }

  const monthNames: Record<string, string> = {
    January: "يناير",
    February: "فبراير",
    March: "مارس",
    April: "أبريل",
    May: "مايو",
    June: "يونيو",
    July: "يوليو",
    August: "أغسطس",
    September: "سبتمبر",
    October: "أكتوبر",
    November: "نوفمبر",
    December: "ديسمبر",
    Jan: "يناير",
    Feb: "فبراير",
    Mar: "مارس",
    Apr: "أبريل",
    Jun: "يونيو",
    Jul: "يوليو",
    Aug: "أغسطس",
    Sep: "سبتمبر",
    Oct: "أكتوبر",
    Nov: "نوفمبر",
    Dec: "ديسمبر",
  };

  const translatedDate = source
    .replace(
      /\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g,
      (month) => monthNames[month],
    )
    .replace(/\bAM\b/g, "ص")
    .replace(/\bPM\b/g, "م");

  return translatedDate === source ? source : translatedDate;
}

function translateNode(node: Node, locale: SiteLocale) {
  if (node.nodeType === Node.TEXT_NODE) {
    const textNode = node as Text;
    const source = originalText.get(textNode) ?? textNode.data;
    originalText.set(textNode, source);
    const translated =
      translateDynamicText(source, locale) === source
        ? translate(locale, source)
        : translateDynamicText(source, locale);
    if (textNode.data !== translated) {
      textNode.data = translated;
    }
    return;
  }

  if (!(node instanceof Element)) return;

  const sourceText = node.textContent?.trim();
  if (
    sourceText &&
    Array.from(node.childNodes).every(
      (child) =>
        child.nodeType === Node.TEXT_NODE ||
        child.nodeType === Node.COMMENT_NODE,
    )
  ) {
    const translatedText = translateDynamicText(sourceText, locale);
    if (translatedText !== sourceText) {
      node.textContent = translatedText;
      return;
    }
  }

  translateAttributes(node, locale);
  node.childNodes.forEach((child) => translateNode(child, locale));
}

export default function UiTranslator({ locale }: UiTranslatorProps) {
  useEffect(() => {
    const root = document.documentElement;
    root.lang = locale;
    root.dir = locale === "ar" ? "rtl" : "ltr";
    persistLocalePreference(locale);

    const translateDocument = () => {
      observer.disconnect();
      translateNode(document.body, locale);
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["placeholder", "aria-label", "title"],
      });
    };

    const observer = new MutationObserver(translateDocument);
    translateDocument();

    return () => observer.disconnect();
  }, [locale]);

  return null;
}
