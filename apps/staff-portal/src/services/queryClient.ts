import { createQueryClient } from "@kgpay/common";
import { useSessionStore } from "../stores/sessionStore";

export const queryClient = createQueryClient();

// Le cache contient des données financières et de contact : jamais conservé après la fin de session.
useSessionStore.subscribe((state, previous) => {
  if (state.status !== "authenticated" && previous.status === "authenticated") {
    queryClient.clear();
  }
});
