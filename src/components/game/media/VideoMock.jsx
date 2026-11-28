import { Play } from "lucide-react";
import QuizImage from "../QuizImage";

export default function VideoMock({ media }) {
  return (
    <div>
      <QuizImage
        src={media.imageUrl}
        alt=""
        className="min-h-32"
        overlay={
          <div className="absolute inset-0 flex items-start justify-between bg-black/20 p-3">
            <span className="rounded-md bg-black/70 px-2 py-1 font-mono text-xs text-white">
              {media.duration}
            </span>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-black/60 text-white ring-1 ring-white/60">
              <Play className="ml-0.5 h-5 w-5 fill-current" aria-hidden="true" />
            </span>
          </div>
        }
      />
      <div className="space-y-2 p-4">
        <p className="text-sm font-semibold">{media.caption}</p>
        <p className="text-xs text-muted-foreground">{media.handle} · {media.views} views</p>
        <div className="h-1 rounded-full bg-muted">
          <div className="h-full w-1/3 rounded-full bg-primary" />
        </div>
      </div>
    </div>
  );
}
