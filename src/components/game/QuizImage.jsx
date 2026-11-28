import { useState } from "react";
import { ImageIcon } from "lucide-react";
import { Image } from "@/components/ui/image";

/**
 * Reusable quiz image.
 * Renders the backend-provided image when `src` is a valid URL, otherwise a
 * labelled placeholder. A failed load falls back to the placeholder too.
 */
export default function QuizImage({ src, alt = "Quiz image", overlay = null, className = "", onReady }) {
  const [failedSource, setFailedSource] = useState(null);
  const hasImage = Boolean(src) && failedSource !== src;

  return (
    <div
      className={`relative flex aspect-[4/3] max-h-[40vh] w-full items-center justify-center overflow-hidden bg-secondary ${className}`}
    >
      {hasImage ? (
        <Image
          src={src}
          alt={alt}
          onLoad={onReady}
          onError={() => setFailedSource(src)}
          className="h-full w-full object-contain"
        />
      ) : (
        <div className="flex flex-col items-center gap-2 px-6 text-center">
          <span className="grid h-11 w-11 place-items-center rounded-2xl border border-border bg-muted">
            <ImageIcon className="h-5 w-5 text-muted-foreground" />
          </span>
          <p className="text-[12px] font-medium text-muted-foreground" role="status">{src ? "Image could not load" : "Image unavailable"}</p>
          {src && <button type="button" className="game-btn border bg-card text-sm" onClick={() => setFailedSource(null)}>Retry image</button>}
        </div>
      )}
      {overlay}
    </div>
  );
}