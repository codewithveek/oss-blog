import axios from "axios";
import { getErrorMessage } from "./auth";

export type PersonalKey = {
  id: number;
  name: string;
  prefix: string;
  scopes: string;
  created_at: string | null;
  last_used_at: string | null;
  expires_at: string | null;
};

export type ConnectedApp = {
  client_id: string;
  name: string;
  client_uri: string | null;
  scopes: string;
  created_at: string | null;
  last_used_at: string | null;
};

export type NewKeyInput = { name: string; scope: "read" | "read write"; expiresInDays: 30 | 90 | 365 | null };

/** The signed-in user's personal keys and connected AI apps. */
export async function getApiAccess() {
  const { data } = await axios.get<{ tokens: PersonalKey[]; apps: ConnectedApp[] }>("/api/api-access");
  return data;
}

/** Creates a key and returns its secret, which is shown once. */
export async function createPersonalKey(input: NewKeyInput) {
  try {
    const { data } = await axios.post<{ id: number; token: string }>("/api/api-access/tokens", input);
    return data;
  } catch (error) {
    throw new Error(getErrorMessage(error, "The key couldn't be created."));
  }
}

export async function revokePersonalKey(id: number) {
  try {
    await axios.delete(`/api/api-access/tokens/${id}`);
  } catch (error) {
    throw new Error(getErrorMessage(error, "The key couldn't be revoked."));
  }
}

export async function disconnectApp(clientId: string) {
  try {
    await axios.delete(`/api/api-access/apps/${encodeURIComponent(clientId)}`);
  } catch (error) {
    throw new Error(getErrorMessage(error, "The app couldn't be disconnected."));
  }
}
