import { flatProductText } from "@rakazo/core/thread-cards";
import { handOffCart } from "@rakazo/i18n/cart-checkout";
import type { Sources } from "../../app.contract.d.ts";
import { reply, rpc } from "../api/client.ts";
import { composerMentions } from "./mentions.ts";
import { openThread, threadTarget } from "./thread-store.ts";

function target(kind: string, id: string, expectedThreadId: string) {
  return { ...threadTarget(kind, id), expectedThreadId };
}

export const cartSources: Pick<
  Sources,
  "shoppingCart" | "addProduct" | "removeProducts" | "prepareCart"
> = {
  shoppingCart: async ([kind, id, thread], store) => {
    if (!thread) return { entries: [] };
    const items = await rpc(store, "threads/cart", target(kind, id, thread));
    return {
      entries: items.map(({ entryId, item }) => ({
        id: entryId,
        title: [flatProductText(item.title), flatProductText(item.variant)]
          .filter(Boolean)
          .join(" · "),
        price: flatProductText(item.price) ?? "",
      })),
    };
  },
  addProduct: ([kind, id, thread, messageId, index], store) =>
    reply(async () => {
      await rpc(store, "threads/addCartItem", { ...target(kind, id, thread), messageId, index });
    }),
  removeProducts: ([kind, id, thread, only], store) =>
    reply(async () => {
      await rpc(store, "threads/clearCart", { ...target(kind, id, thread), only });
    }),
  prepareCart: async ([kind, id, thread, shown, draft, picked], store) => {
    let text = "";
    let only: string[] = [];
    const result = await reply(async () => {
      const mentions = await composerMentions(store, kind, id, draft, picked);
      only = await handOffCart(
        shown,
        (checkout) => rpc(store, "threads/cart", { ...target(kind, id, thread), checkout }),
        () => ({
          members: kind === "group" ? (openThread(kind, id).snapshot?.members ?? []) : undefined,
          snapshot: (append) => ({
            promptText: append ? [draft, append].filter(Boolean).join("\n\n") : draft,
            mentions,
          }),
          append: (value) => {
            text = value;
          },
        }),
      );
    });
    return { ...result, text, only };
  },
};
