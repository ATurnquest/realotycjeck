import { useState } from "react";
import { ImageIcon } from "lucide-react";
import { Image } from "@/components/ui/image";

/**
 * Reusable quiz image.
 * Renders the backend-provided image when `src` is a valid URL, otherwise a
 * labelled placeholder. A failed load falls back to the placeholder too.
 */
export default function QuizImage({ src, alt = "Quiz image", overlay = null, className = "" }) {
  const [failed, setFailed] = useState(false);
  const hasImage = Boolean(src) && !failed;

  return (
    <div
      className={`relative flex aspect-[4/3] max-h-[40vh] w-full items-center justify-center overflow-hidden bg-[#080A16] ${className}`}
    >
      {hasImage ? (
        <Image
          src={src}
          alt={alt}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex flex-col items-center gap-2 px-6 text-center">
          <span className="grid h-11 w-11 place-items-center rounded-2xl border border-white/10 bg-white/[0.05]">
            <ImageIcon className="h-5 w-5 text-white/40" />
          </span>
          <p className="text-[12px] font-medium text-white/45">Image placeholder</p>
        </div>
      )}
      {overlay}
    </div>
  );
}