import HomePage from "@/components/HomePage";
import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "https://www.hairpath.io/" },
};

export default function Page() {
  return <HomePage />;
}
