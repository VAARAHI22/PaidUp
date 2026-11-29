import type { Metadata } from "next";
import { SignUpForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = { title: "Sign up | PaidUp" };

export default function Page() {
  return <SignUpForm />;
}
