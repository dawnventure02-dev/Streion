import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { ensureProfile, getAuth } from "@/lib/auth";
import { safeNextPath } from "@/lib/auth-rules";

/**
 * Where links from emails and Google's sign-in come back to.
 * - ?token_hash=...&type=recovery: a password-reset link. Starts a session, then /reset-password.
 * - ?code=...: Google sign-in. Starts a session, creates the profile on first visit, then `next`.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const auth = await getAuth();

  const tokenHash = params.get("token_hash");
  if (tokenHash) {
    const result = params.get("type") === "recovery" ? await auth.verifyRecoveryToken(tokenHash) : null;
    redirect(result?.ok ? "/reset-password" : "/forgot-password?link=expired");
  }

  const code = params.get("code");
  if (code) {
    const result = await auth.exchangeOAuthCode(code);
    if (result.ok) {
      await ensureProfile(result.user.id, { fullName: result.fullName ?? result.user.email.split("@")[0] });
      redirect(safeNextPath(params.get("next")));
    }
  }

  redirect("/login?error=link");
}
