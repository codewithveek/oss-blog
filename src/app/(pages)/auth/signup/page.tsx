import SignUp from "@/src/app/components/Auth/SignUp";
import { getSession } from "@/src/lib/auth/next-auth";
import { redirect } from "next/navigation";

export default async function Page() {
  const session = await getSession();
  if (session) {
    redirect("/");
  }
  return <SignUp />;
}
