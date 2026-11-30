import type { Metadata } from "next";
import { NotFoundPageContent } from "@/components/not-found-page-content";

export const metadata: Metadata = {
  title: "Page Not Found",
  description: "The page you’re looking for doesn’t exist or may have moved.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function NotFound() {
  return <NotFoundPageContent />;
}
