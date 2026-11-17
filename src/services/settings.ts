import axios from "axios";
import type { SettingEntry, SiteSettings } from "@/src/types";
import { getErrorMessage } from "./auth";

export async function fetchAllSettings() {
  const { data } = await axios.get<{ data: SiteSettings }>("/api/settings");
  return data.data;
}

export async function saveSettings(changes: Partial<Record<string, SettingEntry>>) {
  try {
    await axios.post("/api/settings", changes);
  } catch (error) {
    throw new Error(getErrorMessage(error, "Settings couldn't be saved."));
  }
}
