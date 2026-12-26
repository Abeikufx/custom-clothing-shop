type StarRatingProps = {
  rating: number;
  className?: string;
};

export function StarRating({ rating, className = "" }: StarRatingProps) {
  const filled = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));

  return (
    <span
      className={`inline-flex items-center gap-0.5 ${className}`}
      aria-label={`${filled} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <span
          key={star}
          aria-hidden="true"
          className={star <= filled ? "text-[#c9845a]" : "text-[#8fb6d4]"}
        >
          {star <= filled ? "★" : "☆"}
        </span>
      ))}
    </span>
  );
}

export function reviewWasEdited(createdAt: string, updatedAt: string) {
  const created = new Date(createdAt).getTime();
  const updated = new Date(updatedAt).getTime();
  if (!Number.isFinite(created) || !Number.isFinite(updated)) return false;
  return updated - created > 2000;
}
