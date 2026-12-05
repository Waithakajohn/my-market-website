import { queryOptions } from "@tanstack/react-query";
import { getAdminData } from "./api";
export const adminQuery = queryOptions({ queryKey: ["admin-data"], queryFn: () => getAdminData(), staleTime: 0 });
