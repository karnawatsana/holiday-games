// Display headline with one italic accent word, as "HOLIDAY" in the invite.
export function Title({
  before,
  accent,
  after,
  className = "text-5xl",
  as: Tag = "h1",
}: {
  before?: string;
  accent: string;
  after?: string;
  className?: string;
  as?: "h1" | "h2" | "h3";
}) {
  return (
    <Tag className={`display ${className}`}>
      {before && <>{before} </>}
      <em className="text-mustard">{accent}</em>
      {after && <> {after}</>}
    </Tag>
  );
}
