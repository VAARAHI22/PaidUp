import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = { title: "Set a new password | PaidUp" };

export default function Page() {
  return <ResetPasswordForm />;
}
