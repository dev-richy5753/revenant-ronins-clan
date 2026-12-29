import { getCurrentUser } from "@/lib/auth";
import { ApiError, open } from "@/lib/http";

export const GET = open(async () => {
  const user = await getCurrentUser();
  if (!user) throw new ApiError(401, "Not signed in.");
  return { username: user.username, status: user.status };
});
