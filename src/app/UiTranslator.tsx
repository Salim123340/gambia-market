"use client";

import { useEffect } from "react";
import type { SiteLocale } from "@/lib/locale";
import { arabicTranslations } from "@/lib/translations";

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
      locale === "ar" ? arabicTranslations[source] ?? source : source,
    );
  });
}

function translateNode(node: Node, locale: SiteLocale) {
  if (node.nodeType === Node.TEXT_NODE) {
    const textNode = node as Text;
    const source = originalText.get(textNode) ?? textNode.data;
    originalText.set(textNode, source);
    const translated = locale === "ar" ? arabicTranslations[source] : source;
    if (translated !== undefined && textNode.data !== translated) {
      textNode.data = translated;
    }
    return;
  }

  if (!(node instanceof Element)) return;
  translateAttributes(node, locale);
  node.childNodes.forEach((child) => translateNode(child, locale));
}

export default function UiTranslator({ locale }: UiTranslatorProps) {
  useEffect(() => {
    const root = document.documentElement;
    root.lang = locale;
    root.dir = locale === "ar" ? "rtl" : "ltr";

    let translating = false;
    const translateDocument = () => {
      if (translating) return;
      translating = true;
      translateNode(document.body, locale);
      translating = false;
    };

    translateDocument();
    const observer = new MutationObserver(translateDocument);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["placeholder", "aria-label", "title"],
    });

    return () => observer.disconnect();
  }, [locale]);

  return null;
}
