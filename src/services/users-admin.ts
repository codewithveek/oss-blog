import axios from "axios";
import type { PaginatedResponse, RolesSelect, UserSelect } from "@/src/types";
import { objectToQueryParams } from "@/src/utils";
import { getErrorMessage } from "./auth";

export type AdminUser = Omit<UserSelect, "password">;

export async function listUsers(params: { search: string; role: string; page: number; limit: number }) {
  const { data } = await axios.get<PaginatedResponse<AdminUser>>(
    `/api/users?${objectToQueryParams({
      search: params.search || undefined,
      role: params.role || undefined,
      page: params.page,
      limit: params.limit,
    })}`
  );
  return data;
}

export async function listRoles() {
  const { data } = await axios.get<{ data: RolesSelect[] }>("/api/roles");
  return data.data ?? [];
}

export type UserForm = {
  name: string;
  email: string;
  username?: string;
  title?: string;
  bio?: string;
  role_id: number;
  account_status?: string;
  password?: string;
};

export async function createUser(form: UserForm) {
  try {
    await axios.post("/api/users", form);
  } catch (error) {
    throw new Error(getErrorMessage(error, "The account couldn't be created."));
  }
}

export async function updateUser(authId: string, changes: Partial<UserForm>) {
  try {
    await axios.patch(`/api/users/${encodeURIComponent(authId)}`, changes);
  } catch (error) {
    throw new Error(getErrorMessage(error, "The account couldn't be updated."));
  }
}
