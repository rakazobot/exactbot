import type { ProductItem } from "@rakazo/contracts";
import { productRestockCard } from "@rakazo/core/product-card";
import {
  flatProductText,
  productLinkHref,
  productPhotos,
  productStoreName,
} from "@rakazo/core/thread-cards";
import { productBuyText } from "@rakazo/i18n/product-buy";
import { restockNotifyText } from "@rakazo/i18n/restock-notify";
import type { Result } from "../../app.contract.d.ts";

type Cards = Result<"thread">["rows"][number]["products"];

export function productCards(
  id: string,
  items: readonly ProductItem[],
  messageId = "",
  offset = 0,
): Cards {
  const cards = items.flatMap((item, index) => {
    const title = flatProductText(item.title);
    if (!title) return [];
    const stock = productRestockCard(item);
    const offer = item.orderHref
      ? undefined
      : stock.watchUrl
        ? restockNotifyText(item)
        : productBuyText(item);
    const href = productLinkHref(item.href) ?? "";
    return [
      {
        id: `${index}:${title}`,
        messageId,
        index: offset + index,
        title,
        href,
        order: productLinkHref(item.orderHref) ?? "",
        offer: offer ?? "",
        action: stock.soldOut ? "Notify me" : item.isHotel ? "Book" : "Buy",
        variant: flatProductText(item.variant) ?? "",
        price: flatProductText(item.price) ?? "",
        store: flatProductText(productStoreName(item)) ?? "",
        badge: stock.outOfStockBadge ? "Out of stock" : (flatProductText(item.badge) ?? ""),
        rating: item.rating === undefined ? "" : String(item.rating),
        reviews:
          item.reviews === undefined
            ? ""
            : `${item.reviews} ${item.reviews === 1 ? "review" : "reviews"}`,
        photos: [...new Set(productPhotos(item).map((url) => new URL(url).href))],
      },
    ];
  });
  return { id, items: cards, photoSet: cards.flatMap((card) => card.photos).join("\n") };
}
