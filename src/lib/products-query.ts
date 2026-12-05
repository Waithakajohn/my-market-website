import { queryOptions } from "@tanstack/react-query";
import { getStorefront } from "./catalog.functions";

export const storefrontQuery = queryOptions({ queryKey: ["storefront"], queryFn: () => getStorefront(), staleTime: 30_000 });
/** @deprecated use storefrontQuery */
export const productsQuery = storefrontQuery;
