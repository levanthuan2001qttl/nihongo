import { Fragment } from "react";
import { parseMarkup, splitJapanese, type Segment } from "@/shared/japanese/furigana";

function Segments({ segments }: { segments: Segment[] }) {
  return segments.map((segment, index) => {
    switch (segment.kind) {
      case "text":
        return <Fragment key={index}>{segment.text}</Fragment>;
      case "ruby":
        return (
          <ruby key={index}>
            {segment.base}
            <rp>（</rp>
            <rt>{segment.reading}</rt>
            <rp>）</rp>
          </ruby>
        );
      case "target":
        return (
          <span
            key={index}
            className="underline decoration-primary decoration-2 underline-offset-8"
          >
            <Segments segments={segment.children} />
          </span>
        );
      case "blank":
        return (
          <span key={index}>
            <span
              aria-hidden
              className="mx-1 inline-block w-16 border-b-2 border-primary align-baseline"
            />
            <span className="sr-only">（　　）</span>
          </span>
        );
    }
  });
}

/** Câu tiếng Nhật có furigana, chỗ trống và gạch chân. */
export function JpText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  return (
    <span lang="ja" className={className}>
      <Segments segments={parseMarkup(text)} />
    </span>
  );
}

/** Câu tiếng Việt có chèn tiếng Nhật. */
export function ViText({ text }: { text: string }) {
  return splitJapanese(text).map((part, index) =>
    part.ja ? (
      <span key={index} lang="ja">
        {part.text}
      </span>
    ) : (
      <Fragment key={index}>{part.text}</Fragment>
    ),
  );
}
