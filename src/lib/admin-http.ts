import { requireAdminApi, type CurrentAdmin } from "./admin-auth";
import { open } from "./http";

type Params = Record<string, string>;

/**
 * Every route under /api/admin goes through here, so an ordinary member — or
 * anyone at all — is refused before the handler runs.
 */
export function adminRoute<P extends Params = Params>(
  fn: (ctx: { req: Request; params: P; admin: CurrentAdmin }) => Promise<unknown>,
) {
  return open<P>(async (ctx) => {
    const admin = await requireAdminApi();
    return fn({ ...ctx, admin });
  });
}
