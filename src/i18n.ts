import zhCN from '../locales/zh-CN.json';
import enUS from '../locales/en-US.json';

type ShippedLocale = 'zh-CN' | 'en-US';

const FLAT_CATALOGS: Record<ShippedLocale, Record<string, string>> = {
  'zh-CN': {},
  'en-US': {},
};

function flatten(prefix: string, obj: Record<string, unknown>, out: Record<string, string>): void {
  for (const [k, v] of Object.entries(obj)) {
    if (k === '_version') continue;
    const next = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') {
      out[next] = v;
    } else if (v && typeof v === 'object' && !Array.isArray(v)) {
      flatten(next, v as Record<string, unknown>, out);
    }
  }
}

flatten('', zhCN, FLAT_CATALOGS['zh-CN']);
flatten('', enUS, FLAT_CATALOGS['en-US']);

function resolveLocaleTag(raw: string): ShippedLocale {
  return raw.trim().toLowerCase().split(/[-_.@]/)[0] === 'zh' ? 'zh-CN' : 'en-US';
}

const browserLanguage = typeof navigator !== 'undefined'
  ? navigator.languages?.[0] || navigator.language
  : '';
let activeLocale = resolveLocaleTag(browserLanguage || 'en-US');

export function isMacPlatform(): boolean {
  return typeof navigator !== 'undefined' && /Mac/i.test(navigator.platform || navigator.userAgent);
}

export function isWindowsPlatform(): boolean {
  return typeof navigator !== 'undefined' && /Win/i.test(navigator.platform || navigator.userAgent);
}

export function setActiveLocale(setting?: string | null, backendResolved?: string | null): ShippedLocale {
  const tag = setting?.trim();
  const language = tag && tag.toLowerCase() !== 'auto' ? tag : backendResolved || browserLanguage;
  activeLocale = resolveLocaleTag(language || 'en-US');
  if (typeof document !== 'undefined') {
    document.documentElement.lang = activeLocale;
  }
  return activeLocale;
}

export function t(key: string, vars?: Record<string, string | number>): string {
  const raw =
    FLAT_CATALOGS[activeLocale]?.[key] ??
    FLAT_CATALOGS['en-US']?.[key] ??
    key;
  if (!vars) return raw;
  let out = raw;
  for (const [k, v] of Object.entries(vars)) {
    out = out.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
  }
  return out;
}

export function applyDomTranslations(root: Document | HTMLElement = document): void {
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (key) el.textContent = t(key);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach((el) => {
    const rawKey = el.dataset.i18nTitle;
    if (!rawKey) return;
    el.title = t(rawKey);
  });
}
