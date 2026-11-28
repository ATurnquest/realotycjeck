import { Play } from "lucide-react";
import QuizImage from "../QuizImage";

export default function VideoMock({ media }) {
  return (
    <QuizImage
      src={media.imageUrl}
      alt=""
      overlay={
        <>
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-black/40" />

          <span className="absolute left-3 top-3 rounded-md bg-black/60 px-1.5 py-0.5 font-mono text-[10px] text-white/80">
            {media.duration}
          </span>

          <span className="absolute inset-0 grid place-items-center">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-white/15 ring-1 ring-white/40 backdrop-blur-sm">
              <Play className="ml-0.5 h-6 w-6 fill-white text-white" />
            </span>
          </span>

          <div className="absolute inset-x-3 bottom-3">
            <p className="text-[13px] leading-snug text-white/90">{media.caption}</p>
            <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-white/55">
              <span>{media.handle}</span>
              <span>·</span>
              <span>{media.views} views</span>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/25">
              <div className="h-full w-1/3 rounded-full bg-white/85" />
            </div>
          </div>
        </>
      }
    />
  );
}