"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Heart } from "lucide-react";
import type { Track } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAuth } from "./AuthProvider";
import { useLikes } from "./LikesProvider";
import { useToast } from "./Toast";

export default function HeartButton({
  track,
  className,
  size = "md",
  tone = "light",
}: {
  track: Track;
  className?: string;
  size?: "sm" | "md";
  tone?: "light" | "dark";
}) {
  const { user } = useAuth();
  const { isLiked, toggleLike } = useLikes();
  const { push } = useToast();
  const router = useRouter();
  const [pending, setPending] = useState(false);

  const liked = isLiked(track);

  async function handleClick(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();

    if (!user) {
      router.push("/login");
      return;
    }
    if (pending) return;

    setPending(true);
    try {
      const nowLiked = await toggleLike(track);
      push({
        title: nowLiked ? "Added to Liked songs" : "Removed from Liked songs",
        description: track.title,
        tone: nowLiked ? "success" : "info",
      });
    } catch (error) {
      console.error("Could not update like:", error);
      push({
        title: "Couldn't update that like",
        description: "Check your connection and try again.",
        tone: "error",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      whileTap={{ scale: 0.78 }}
      aria-label={liked ? "Remove from liked songs" : "Save to liked songs"}
      aria-pressed={liked}
      className={cn(
        "group/heart inline-flex items-center justify-center rounded-full border transition-colors",
        tone === "dark"
          ? liked
            ? "border-vermilion/70 bg-vermilion/20"
            : "border-paper/20 bg-transparent hover:border-paper/50"
          : liked
            ? "border-vermilion bg-vermilion/10"
            : "border-ink/20 bg-paper-3/70 hover:border-ink",
        size === "sm" ? "h-8 w-8" : "h-10 w-10",
        className,
      )}
    >
      <motion.span
        key={liked ? "liked" : "unliked"}
        initial={{ scale: liked ? 0.6 : 1 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 500, damping: 18 }}
        className="flex"
      >
        <Heart
          className={cn(
            "transition-colors",
            size === "sm" ? "h-4 w-4" : "h-[18px] w-[18px]",
            liked
              ? "fill-vermilion text-vermilion"
              : tone === "dark"
                ? "text-paper/60 group-hover/heart:text-paper"
                : "text-ink/45 group-hover/heart:text-ink",
          )}
        />
      </motion.span>
    </motion.button>
  );
}
