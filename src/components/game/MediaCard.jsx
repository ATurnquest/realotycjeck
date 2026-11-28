import PostMock from "./media/PostMock";
import VideoMock from "./media/VideoMock";
import TextMock from "./media/TextMock";
import ArticleMock from "./media/ArticleMock";
import QuizImage from "./QuizImage";

export default function MediaCard({ challenge }) {
  const { kind, media } = challenge;

  return (
    <div className="overflow-hidden rounded-[26px] border border-white/10 bg-[#0A0C1A] shadow-[0_30px_90px_-45px_rgba(139,92,246,0.9)]">
      {kind === "post" && <PostMock media={media} />}
      {kind === "image" && <QuizImage src={media.imageUrl} />}
      {kind === "video" && <VideoMock media={media} />}
      {kind === "text" && <TextMock media={media} />}
      {kind === "article" && <ArticleMock media={media} />}
    </div>
  );
}