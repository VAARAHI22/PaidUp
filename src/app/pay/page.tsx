import type { Metadata } from "next";
import { Suspense } from "react";
import { PayRequest } from "@/components/app/pay-request";

export const metadata: Metadata = {
  title: "PaidUp: Payment request",
  robots: { index: false },
};

export default function PayPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <PayRequest />
    </Suspense>
  );
}
