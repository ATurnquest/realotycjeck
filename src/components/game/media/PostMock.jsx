import { BadgeCheck, Bookmark, Heart, MessageCircle, MoreHorizontal, Send } from "lucide-react";
import QuizImage from "../QuizImage";

export default function PostMock({ media }) {
  return (
    <div>
      <div className="flex items-center gap-2.5 px-4 pt-4">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
          {media.avatar}
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 truncate text-[13px] font-medium text-foreground">
            {media.handle}
            <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-primary" />
          </p>
          <p className="text-[11px] text-muted-foreground">{media.time} · suggested for you</p>
        </div>
        <MoreHorizontal className="h-4 w-4 shrink-0 text-muted-foreground" />
      </div>

      <p className="px-4 pt-2.5 text-[13px] leading-snug text-foreground">{media.caption}</p>

      <div className="mt-3">
        <QuizImage src={media.imageUrl} alt="" />
      </div>

      <div className="flex items-center gap-4 px-4 py-3 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1"><Heart className="h-4 w-4" />{media.likes}</span>
        <span className="inline-flex items-center gap-1"><MessageCircle className="h-4 w-4" />{media.comments}</span>
        <Send className="ml-auto h-4 w-4" />
        <Bookmark className="h-4 w-4" />
      </div>
    </div>
  );
}