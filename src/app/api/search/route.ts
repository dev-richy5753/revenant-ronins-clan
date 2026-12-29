import { open } from "@/lib/http";
import { searchFighters } from "@/lib/queries";

export const GET = open(async ({ req }) => {
  const term = new URL(req.url).searchParams.get("q")?.trim().slice(0, 24) ?? "";
  return { fighters: term ? await searchFighters(term) : [] };
});
