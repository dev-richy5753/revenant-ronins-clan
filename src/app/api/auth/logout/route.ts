import { endSession } from "@/lib/auth";
import { open } from "@/lib/http";

export const POST = open(async () => {
  await endSession();
});
