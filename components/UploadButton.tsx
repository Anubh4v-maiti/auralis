"use client";

import { useRef, useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { getSupabase } from "@/lib/supabase/client";
import { safeFileName } from "@/lib/utils";
import { useAuth } from "./AuthProvider";
import { useToast } from "./Toast";

const MAX_FILE_BYTES = 50 * 1024 * 1024;

export default function UploadButton({
  onUploaded,
}: {
  onUploaded?: () => void | Promise<void>;
}) {
  const { user } = useAuth();
  const { push } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [error, setError] = useState<string | null>(null);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    if (!user) {
      setError("Sign in to upload music.");
      return;
    }

    const accepted = Array.from(files).filter(
      (file) =>
        file.type.startsWith("audio/") ||
        /\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(file.name),
    );

    if (accepted.length === 0) {
      setError("Choose an audio file (MP3, M4A, WAV, OGG…).");
      return;
    }

    const supabase = getSupabase();
    setBusy(true);
    setError(null);
    setProgress({ done: 0, total: accepted.length });

    let failures = 0;

    for (const file of accepted) {
      if (file.size > MAX_FILE_BYTES) {
        setError(`${file.name} is larger than 50 MB.`);
        failures += 1;
        continue;
      }

      const extension = file.name.split(".").pop()?.toLowerCase() || "mp3";
      const path = `${user.id}/${crypto.randomUUID()}-${safeFileName(file.name)}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("user-uploads")
        .upload(path, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type || "audio/mpeg",
        });

      if (uploadError) {
        setError(uploadError.message);
        failures += 1;
        continue;
      }

      const title = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim();

      const { error: insertError } = await supabase.from("uploads").insert({
        user_id: user.id,
        file_path: path,
        title: title || "Untitled upload",
      });

      if (insertError) {
        await supabase.storage.from("user-uploads").remove([path]);
        setError(insertError.message);
        failures += 1;
      }

      setProgress((current) => ({ ...current, done: current.done + 1 }));
    }

    if (failures === 0) {
      setError(null);
      push({
        title: "Upload complete",
        description: `${accepted.length} file${accepted.length === 1 ? "" : "s"} added to your vault.`,
        tone: "success",
      });
      await onUploaded?.();
    }

    setBusy(false);
    setProgress({ done: 0, total: 0 });
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="flex flex-col items-end gap-1.5">
      <input
        ref={inputRef}
        type="file"
        accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.flac"
        multiple
        hidden
        onChange={(event) => void handleFiles(event.target.files)}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className="btn-outline bg-paper-3 disabled:opacity-60"
      >
        {busy ? (
          <Loader2 className="h-4 w-4 animate-spin text-vermilion" />
        ) : (
          <Upload className="h-4 w-4 text-vermilion" />
        )}
        {busy ? `Uploading ${progress.done}/${progress.total}…` : "Upload MP3"}
      </button>
      {error ? (
        <p className="max-w-xs text-right text-[11px] leading-snug text-vermilion">
          {error}
        </p>
      ) : null}
    </div>
  );
}
