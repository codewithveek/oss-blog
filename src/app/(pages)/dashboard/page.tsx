import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/src/lib/auth/next-auth";
import { getDashboardNavigation } from "@/src/lib/dashboard/nav-links";

/** Sends people to the first dashboard section they can use. */
export default async function Page() {
  const session = await getSession();
  const [first] = getDashboardNavigation(session?.user?.permissions ?? []);
  if (first) redirect(first.href);

  // Signed in with dashboard access but no section permissions.
  return (
    <div className="py-24 text-center">
      <h1 className="font-heading text-2xl font-semibold text-foreground">Nothing to manage yet</h1>
      <p className="mt-2 text-muted-foreground">
        Your account can open the dashboard but has no sections assigned. Ask an administrator for access.
      </p>
      <Link href="/" className="mt-6 inline-block font-semibold text-brand hover:underline">
        Back to the site
      </Link>
    </div>
  );
}
