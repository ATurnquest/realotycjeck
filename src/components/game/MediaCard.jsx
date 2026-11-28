import PostMock from "./media/PostMock";
import VideoMock from "./media/VideoMock";
import TextMock from "./media/TextMock";
import ArticleMock from "./media/ArticleMock";
import QuizImage from "./QuizImage";

export default function MediaCard({ challenge, onImageReady }) {
  const { kind, media } = challenge;

  return (
    <div className="overflow-hidden rounded-[26px] border border-border bg-card shadow-sm">
      {kind === "post" && <PostMock media={media} />}
      {kind === "image" && <QuizImage key={media.imageUrl} src={media.imageUrl} onReady={onImageReady} />}
      {kind === "video" && <VideoMock media={media} />}
      {kind === "text" && <TextMock media={media} />}
      {kind === "article" && <ArticleMock media={media} />}
    </div>
  );
}