import { Suspense } from "react";
import VerifyOtp from "@/components/VerifyOtp";
import Loading from "@/components/Loading";

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <VerifyOtp />
    </Suspense>
  );
}
