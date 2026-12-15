import { apiPost } from "./api";
import { queryClient } from "./queryClient";

/** Call right after a successful login/register so auth-aware queries refetch. */
export function beginSession() {
  void queryClient.invalidateQueries();
}

/** Route every sign-out through here: the server cookie is cleared AND the cache is wiped,
 * so the next login on this browser never renders the previous account's data. */
export async function endSession() {
  try {
    await apiPost<{ ok: boolean }>("/auth/logout");
  } catch {
    // session may already be gone server-side; wiping the local cache is what matters
  }
  queryClient.clear();
}
