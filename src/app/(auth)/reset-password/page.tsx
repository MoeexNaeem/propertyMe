import { Suspense, ReactNode } from "react";
import ResetPasswordClient from "@/components/ResetPasswordClient";

export default function Page(): ReactNode {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ResetPasswordClient />
    </Suspense>
  );
}
