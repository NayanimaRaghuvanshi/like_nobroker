import type { Metadata } from "next";
import { Suspense } from "react";
import { PublishSuccess } from "./PublishSuccess";

export const metadata: Metadata = { title: "Your listing is live!", robots: { index: false } };

export default function Page() {
  return <Suspense><PublishSuccess /></Suspense>;
}
