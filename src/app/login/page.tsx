import type { Metadata } from "next";
import { LogInForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = { title: "Log in | PaidUp" };

export default function Page() {
  return <LogInForm />;
}
