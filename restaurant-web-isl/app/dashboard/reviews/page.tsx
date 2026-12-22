"use client";

import { useEffect, useState } from "react";
import { Header, PageHeader } from "@/components/layout/header";
import { Badge, Button, Select, EmptyState } from "@/components/ui";
import { api } from "@/lib/api/client";
import { Star, MessageSquare } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface Review {
  id: string;
  customerName: string;
  customerAvatar?: string | null;
  rating: number;
  comment: string;
  reply?: string | null;
  repliedAt?: string | null;
  createdAt: string;
  orderNumber: string | null;
  orderType?: string | null;
  items: string[];
  menuItemName?: string | null;
  menuItemImage?: string | null;
  isVerified?: boolean;
}

interface ReviewStats {
  averageRating: number;
  totalReviews: number;
  ratingDistribution: Record<number, number>;
  verifiedReviews: number;
}

interface ReviewsResponse {
  data?: {
    reviews?: Review[];
    stats?: ReviewStats;
  };
}

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState<ReviewStats>({
    averageRating: 0,
    totalReviews: 0,
    ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    verifiedReviews: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [ratingFilter, setRatingFilter] = useState("ALL");
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  useEffect(() => {
    loadReviews();
  }, [ratingFilter]);

  const loadReviews = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (ratingFilter !== "ALL") params.set("rating", ratingFilter);
      const res = await api.get<ReviewsResponse>(`/restaurant/reviews?${params}`);
      setReviews(res.data?.reviews || []);
      if (res.data?.stats) setStats(res.data.stats);
    } catch {
      setReviews([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReply = async (reviewId: string) => {
    const text = replyText[reviewId];
    if (!text?.trim()) return;
    try {
      await api.post(`/restaurant/reviews/${reviewId}/reply`, { reply: text });
      loadReviews();
      setReplyText((prev) => ({ ...prev, [reviewId]: "" }));
    } catch {}
  };

  const avgRating = stats.averageRating.toFixed(1);

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Reviews" />
      <div className="p-4 sm:p-6">
        <PageHeader
          title="Customer Reviews"
          breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Reviews" }]}
        />

        {/* Stats */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 mb-6 bg-surface-light rounded-xl border border-border-light p-4">
          <div className="text-center sm:min-w-[96px]">
            <p className="text-3xl font-bold">{avgRating}</p>
            <div className="flex items-center gap-0.5 justify-center mt-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} size={14} className={i < Math.round(Number(avgRating)) ? "fill-yellow-400 text-yellow-400" : "text-border-light"} />
              ))}
            </div>
            <p className="text-xs text-text-secondary mt-1">{stats.totalReviews} reviews</p>
          </div>
          <div className="flex-1 min-w-0 space-y-1">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = stats.ratingDistribution[star] ?? 0;
              const pct = stats.totalReviews > 0 ? (count / stats.totalReviews) * 100 : 0;
              return (
                <div key={star} className="flex items-center gap-2 text-xs">
                  <span className="w-3 text-right">{star}</span>
                  <Star size={10} className="fill-yellow-400 text-yellow-400 shrink-0" />
                  <div className="flex-1 h-2 bg-border-light/50 rounded-full overflow-hidden">
                    <div className="h-full bg-yellow-400 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-8 text-right text-text-secondary">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Filter */}
        <div className="mb-6 w-full sm:w-48">
          <Select
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value)}
            options={[
              { value: "ALL", label: "All Ratings" },
              { value: "5", label: "5 Stars" },
              { value: "4", label: "4 Stars" },
              { value: "3", label: "3 Stars" },
              { value: "2", label: "2 Stars" },
              { value: "1", label: "1 Star" },
            ]}
          />
        </div>

        {/* Reviews list */}
        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-36 rounded-xl bg-border-light/40 animate-pulse" />
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <EmptyState
            icon={<MessageSquare size={48} />}
            title="No reviews yet"
            description="Customer reviews will appear here"
          />
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <div key={review.id} className="bg-surface-light rounded-xl border border-border-light p-4">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between mb-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-sm">{review.customerName}</p>
                      {review.orderNumber && (
                        <span className="text-xs text-text-secondary">· Order #{review.orderNumber}</span>
                      )}
                      {review.isVerified && (
                        <Badge variant="success">Verified</Badge>
                      )}
                    </div>
                    {review.orderType && (
                      <p className="text-xs text-text-secondary mt-1">{review.orderType.replace("_", " ")}</p>
                    )}
                    <div className="flex items-center gap-1 mt-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} size={12} className={i < review.rating ? "fill-yellow-400 text-yellow-400" : "text-border-light"} />
                      ))}
                    </div>
                  </div>
                  <span className="text-xs text-text-secondary shrink-0">{formatDistanceToNow(new Date(review.createdAt), { addSuffix: true })}</span>
                </div>

                {review.menuItemName && (
                  <div className="flex items-center gap-2 mb-3 px-2.5 py-2 bg-primary/5 rounded-lg border border-primary/10 w-fit">
                    {review.menuItemImage && (
                      <img src={review.menuItemImage} alt={review.menuItemName} className="w-8 h-8 rounded-md object-cover" />
                    )}
                    <div>
                      <p className="text-[11px] text-text-secondary">Review is for</p>
                      <p className="text-xs font-semibold text-primary">{review.menuItemName}</p>
                    </div>
                  </div>
                )}

                <p className="text-sm text-text-secondary mb-2">{review.comment}</p>

                {review.items.length > 0 && (
                  <div className="mb-3">
                    <p className="text-xs text-text-secondary mb-1.5">Items in this order</p>
                    <div className="flex flex-wrap gap-1">
                    {review.items.map((item, i) => (
                      <Badge key={i} variant="default">{item}</Badge>
                    ))}
                    </div>
                  </div>
                )}

                {/* Reply */}
                {review.reply ? (
                  <div className="bg-bg-light rounded-lg p-3 mt-2 border-l-2 border-primary">
                    <p className="text-xs font-semibold text-primary mb-1">
                      Owner Reply
                      {review.repliedAt && (
                        <span className="font-normal text-text-secondary ml-1">
                          · {formatDistanceToNow(new Date(review.repliedAt), { addSuffix: true })}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-text-secondary">{review.reply}</p>
                  </div>
                ) : (
                  <div className="mt-3">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        placeholder="Write a reply..."
                        value={replyText[review.id] || ""}
                        onChange={(e) => setReplyText((prev) => ({ ...prev, [review.id]: e.target.value }))}
                        className="min-w-0 flex-1 px-3 py-2 text-sm rounded-lg border border-border-light bg-surface-light focus:border-primary outline-none"
                      />
                      <Button size="sm" onClick={() => handleReply(review.id)} className="sm:shrink-0">Reply</Button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
