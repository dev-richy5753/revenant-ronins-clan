import { startSession, verifyPassword } from "@/lib/auth";
import { ApiError, clearThrottle, open, readBody, throttle } from "@/lib/http";
import { getUserByName } from "@/lib/queries";
import { loginInput } from "@/lib/validators";

export const POST = open(async ({ req }) => {
  const input = await readBody(req, loginInput);
  const key = `login:${input.username.toLowerCase()}`;
  throttle(key, 8, 10 * 60_000);

  const user = await getUserByName(input.username);
  const ok = await verifyPassword(input.password, user?.passwordHash ?? null);
  if (user && user.status === "BANNED") {
    throw new ApiError(
      403,
      "This account is banned. An administrator has to lift it before you can sign in.",
    );
  }
  if (!user || !ok) {
    throw new ApiError(401, "That username and password don't match.");
  }

  clearThrottle(key);
  const token = await startSession(user.id);
  return { username: user.username, status: user.status, token };
});
