import { apiPost } from "./api";
import { queryClient } from "./queryClient";
import type { User } from "./types";

/** Call right after a successful login/register so auth-aware queries update immediately. */
export function beginSession(user?: User) {
  if (user) {
    queryClient.setQueryData(["me"], user); // matches useMe's queryKey (also check useMe.ts!)
  }
  void queryClient.invalidateQueries();
}

export async function endSession() {
  try {
    await apiPost<{ ok: boolean }>("/auth/logout");
  } catch {
    // session may already be gone server-side; wiping the local cache is what matters
  }
  queryClient.clear();
}