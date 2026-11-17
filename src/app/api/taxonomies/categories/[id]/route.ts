import { taxonomyItemHandlers } from "@/src/lib/taxonomies/handlers";

export const dynamic = "force-dynamic";
export const { GET, PUT, DELETE } = taxonomyItemHandlers("categories");
