import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = { title: "Forgot password | PaidUp" };

export default function Page() {
  return <ForgotPasswordForm />;
}
