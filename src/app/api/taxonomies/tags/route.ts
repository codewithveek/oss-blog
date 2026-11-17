import { taxonomyCreateHandler, taxonomyListHandler } from "@/src/lib/taxonomies/handlers";

export const dynamic = "force-dynamic";
export const GET = taxonomyListHandler("tags");
export const POST = taxonomyCreateHandler("tags");
