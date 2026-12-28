import type { Metadata } from "next";
import SearchClient from "@/components/SearchClient";

export const metadata: Metadata = {
  title: "Discover · Auralis",
  description:
    "Search the YouTube music catalogue and start building your Auralis library.",
};

export default function HomePage() {
  return <SearchClient />;
}
