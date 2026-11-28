import { Star } from "lucide-react";

function MessageBody({ media }) {
  return (
    <div className="p-4">
      <div className="rounded-2xl border border-border bg-muted p-3.5">
        <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">From</p>
        <p className="mt-0.5 truncate text-[13px] text-foreground">{media.from}</p>
        <p className="mt-2.5 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Subject</p>
        <p className="mt-0.5 text-[13px] text-foreground">{media.subject}</p>
      </div>
      <div className="mt-3.5 space-y-2.5">
        {media.lines.map((line) => (
          <p key={line} className="text-[13px] leading-relaxed text-foreground">{line}</p>
        ))}
      </div>
    </div>
  );
}

function ChatBody({ media }) {
  return (
    <div className="p-4">
      <div className="flex items-center gap-2 border-b border-border pb-3">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground">
          {media.contact.slice(0, 2).toUpperCase()}
        </span>
        <p className="text-[13px] text-foreground">{media.contact}</p>
        <span className="ml-auto font-mono text-[10px] text-muted-foreground">{media.time}</span>
      </div>
      <div className="mt-3.5 space-y-2">
        {media.messages.map((message) => (
          <div key={message.text} className="max-w-[92%] rounded-2xl rounded-bl-sm bg-muted px-3.5 py-2.5">
            <p className="text-[13px] leading-relaxed text-foreground">{message.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ReviewBody({ media }) {
  return (
    <div className="p-4">
      <div className="flex items-center gap-1">
        {Array.from({ length: media.stars }).map((_, index) => (
          <Star key={index} className="h-3.5 w-3.5 fill-amber-300 text-amber-700" />
        ))}
      </div>
      <p className="mt-2 text-[14px] font-medium text-foreground">{media.title}</p>
      <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{media.body}</p>
      <p className="mt-3 text-[11px] text-muted-foreground">{media.author}</p>
    </div>
  );
}

export default function TextMock({ media }) {
  if (media.variant === "chat") return <ChatBody media={media} />;
  if (media.variant === "review") return <ReviewBody media={media} />;
  return <MessageBody media={media} />;
}