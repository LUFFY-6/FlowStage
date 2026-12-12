import React, { Suspense } from "react";
import { LoginPageView } from "@/components/features/auth/login-page-view";

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="fixed inset-0 bg-[#060913]" />}>
      <LoginPageView />
    </Suspense>
  );
}
