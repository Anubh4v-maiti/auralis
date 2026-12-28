import type { Metadata } from "next";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import LoginForm from "@/components/LoginForm";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to Auralis to save music, build playlists and upload tracks.",
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-24">
          <Loader2 className="h-7 w-7 animate-spin text-vermilion" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
