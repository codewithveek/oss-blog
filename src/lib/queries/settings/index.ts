import "server-only";
import { unstable_cache } from "next/cache";
import { db } from "@/src/db";
import { siteSettings } from "@/src/db/schemas";
import { SettingEntry, SiteSettings } from "@/src/types";
import { isSecretKey } from "@/src/utils";
import { encryptKey } from "../../encryption";
import { DEFAULT_SETTINGS, PUBLIC_SETTING_KEYS } from "./config";

/**
 * Stored settings only. Defaults are applied outside the cache, so a new
 * setting's default takes effect at once instead of after the cache expires.
 */
const getStoredSettings = unstable_cache(
  async () => {
    const rows = await db.select().from(siteSettings);
    return Object.fromEntries(
      rows.map((setting) => [
        setting.key,
        {
          value: setting.value || "",
          enabled: Boolean(setting.enabled),
          encrypted: Boolean(setting.encrypted),
        } satisfies SettingEntry,
      ])
    );
  },
  ["getStoredSettings"],
  { tags: ["getSettings"] }
);

/** All settings, secrets included (encrypted). Server-side use only. */
export async function getSettings(): Promise<SiteSettings> {
  return { ...DEFAULT_SETTINGS, ...(await getStoredSettings()) };
}

/**
 * The settings any visitor may see (PUBLIC_SETTING_KEYS). This is what pages
 * embed for client components; secrets never leave the server.
 */
export async function getPublicSettings(): Promise<SiteSettings> {
  const settings = await getSettings();
  const publicSettings = Object.fromEntries(
    PUBLIC_SETTING_KEYS.map((key) => [key, settings[key] ?? DEFAULT_SETTINGS[key]])
  );
  return { ...emptySettings(), ...publicSettings } as SiteSettings;
}

/** Every known key with an empty value, so client code can read any key safely. */
function emptySettings() {
  return Object.fromEntries(
    Object.keys(DEFAULT_SETTINGS).map((key) => [
      key,
      { value: "", enabled: false, encrypted: false } satisfies SettingEntry,
    ])
  );
}

/**
 * Saves settings. Only known keys are accepted. Secret values are encrypted
 * once: a value equal to what's stored is the existing ciphertext coming
 * back from the dashboard and is kept as-is.
 */
export async function updateSettings(newSettings: Partial<SiteSettings>) {
  const current = await getSettings();

  for (const [key, setting] of Object.entries(newSettings)) {
    if (!setting || !(key in DEFAULT_SETTINGS)) continue;

    const value = String(setting.value ?? "");
    const secret = isSecretKey(key);
    const unchanged = value === current[key]?.value;
    const storedValue = secret && value && !unchanged ? encryptKey(value) : value;
    const encrypted = secret && !!storedValue && (unchanged ? !!current[key]?.encrypted || !!value : true);
    const enabled = Boolean(setting.enabled);

    await db
      .insert(siteSettings)
      .values({ key, value: storedValue, enabled, encrypted })
      .onDuplicateKeyUpdate({
        // `enabled` and `encrypted` used to be left out here, so toggles on
        // existing settings never saved.
        set: { value: storedValue, enabled, encrypted, updated_at: new Date() },
      });
  }
}
