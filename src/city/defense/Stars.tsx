import { Star } from "lucide-react";

export const Stars = ({ count }: { count: number }) => (
  <span className="pd-stars" role="img" aria-label={`${count} of 3 stars`}>{[1, 2, 3].map((n) => <Star key={n} size={18} aria-hidden="true" className={n <= count ? "is-on" : ""} />)}</span>
);
