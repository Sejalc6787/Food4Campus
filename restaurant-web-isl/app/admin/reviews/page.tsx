"use client";

import { useCallback, useEffect, useState } from "react";
import { Header, PageHeader } from "@/components/layout/header";
import { Avatar, Badge, SearchInput, Select, EmptyState, Button, Switch } from "@/components/ui";
import { ConfirmDialog } from "@/components/ui/modal";
import { api } from "@/lib/api/client";
import { toast } from "sonner";
import { Star, MessageSquare, Store, Trash2, ShieldCheck, ImageIcon, Eye, EyeOff, Hash } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface AdminReview {
  id: string;
  customerId?: string | null;
  customerName: string;
  customerAvatar?: string;
  customerPhone?: string | null;
  customerEmail?: string | null;
  restaurantId?: string | null;
  restaurantName: string;
  restaurantLogo?: string | null;
  rating: number;
  comment: string | null;
  images: string[];
  reply?: string | null;
  repliedAt?: string | null;
  createdAt: string;
  updatedAt?: string | null;
  orderId?: string | null;
  orderNumber?: string | null;
  orderType?: string | null;
  orderItems: string[];
  isVisible: boolean;
  isVerified: boolean;
  menuItemId?: string | null;
  menuItemName?: string | null;
  menuItemImage?: string | null;
}

interface AdminReviewsResponse {
  data?: {
    reviews?: AdminReview[];
    total?: number;
  };
}

interface RestaurantOption {
  id: string;
  name: string;
}

interface RestaurantsResponse {
  data?: RestaurantOption[] | { restaurants?: RestaurantOption[] };
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [ratingFilter, setRatingFilter] = useState("ALL");
  const [visibilityFilter, setVisibilityFilter] = useState("ALL");
  const [mediaFilter, setMediaFilter] = useState("ALL");
  const [restaurantFilter, setRestaurantFilter] = useState("ALL");
  const [searchText, setSearchText] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [restaurants, setRestaurants] = useState<RestaurantOption[]>([]);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [updatingVisibilityId, setUpdatingVisibilityId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const LIMIT = 20;

  const loadReviews = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(LIMIT) });
      if (ratingFilter !== "ALL") params.set("rating", ratingFilter);
      if (visibilityFilter !== "ALL") params.set("isVisible", visibilityFilter);
      if (mediaFilter === "WITH_MEDIA") params.set("hasImages", "true");
      if (restaurantFilter !== "ALL") params.set("restaurantId", restaurantFilter);
      if (appliedSearch.trim()) params.set("search", appliedSearch.trim());
      const res = await api.get<AdminReviewsResponse>(`/admin/reviews?${params}`);
      setReviews(res.data?.reviews || []);
      setTotal(res.data?.total || 0);
    } catch {
      setReviews([]);
    } finally {
      setIsLoading(false);
    }
  }, [appliedSearch, mediaFilter, page, ratingFilter, restaurantFilter, visibilityFilter]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  useEffect(() => {
    const loadRestaurants = async () => {
      try {
        const res = await api.get<RestaurantsResponse>("/admin/restaurants");
        const payload = res.data;
        const list = Array.isArray(payload) ? payload : payload?.restaurants || [];
        setRestaurants(list);
      } catch {
        setRestaurants([]);
      }
    };

    loadRestaurants();
  }, []);

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/admin/reviews/${deleteId}`);
      toast.success("Review removed");
      setDeleteId(null);
      loadReviews();
    } catch {
      toast.error("Failed to remove review");
      setDeleteId(null);
    }
  };

  const handleVisibilityToggle = async (review: AdminReview, nextValue: boolean) => {
    setUpdatingVisibilityId(review.id);
    try {
      await api.patch(`/admin/reviews/${review.id}/visibility`, { isVisible: nextValue });
      setReviews((current) =>
        current.map((item) => (item.id === review.id ? { ...item, isVisible: nextValue } : item)),
      );
      toast.success(`Review ${nextValue ? "made visible" : "hidden"} successfully`);
    } catch {
      toast.error("Failed to update review visibility");
    } finally {
      setUpdatingVisibilityId(null);
    }
  };

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Reviews" />
      <div className="p-6">
        <PageHeader
          title="All Reviews"
          breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Reviews" }]}
        />

        <div className="grid gap-3 mb-6 lg:grid-cols-[minmax(260px,1fr)_180px_180px_220px_180px_auto]">
          <SearchInput
            value={searchText}
            onChange={setSearchText}
            onSearch={(value) => {
              setAppliedSearch(value);
              setPage(1);
            }}
            placeholder="Search by customer, phone, restaurant, dish, comment..."
          />
          <Select
            value={ratingFilter}
            onChange={(e) => { setRatingFilter(e.target.value); setPage(1); }}
            options={[
              { value: "ALL", label: "All Ratings" },
              { value: "5", label: "5 Stars" },
              { value: "4", label: "4 Stars" },
              { value: "3", label: "3 Stars" },
              { value: "2", label: "2 Stars" },
              { value: "1", label: "1 Star" },
            ]}
          />
          <Select
            value={visibilityFilter}
            onChange={(e) => { setVisibilityFilter(e.target.value); setPage(1); }}
            options={[
              { value: "ALL", label: "All Visibility" },
              { value: "true", label: "Visible" },
              { value: "false", label: "Hidden" },
            ]}
          />
          <Select
            value={restaurantFilter}
            onChange={(e) => { setRestaurantFilter(e.target.value); setPage(1); }}
            options={[
              { value: "ALL", label: "All Restaurants" },
              ...restaurants.map((restaurant) => ({ value: restaurant.id, label: restaurant.name })),
            ]}
          />
          <Select
            value={mediaFilter}
            onChange={(e) => { setMediaFilter(e.target.value); setPage(1); }}
            options={[
              { value: "ALL", label: "All Reviews" },
              { value: "WITH_MEDIA", label: "With Photos" },
            ]}
          />
          {total > 0 && (
            <div className="flex items-center justify-end">
              <span className="text-sm text-text-secondary">{total} review{total !== 1 ? "s" : ""}</span>
            </div>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 rounded-xl bg-border-light/40 animate-pulse" />
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <EmptyState
            icon={<MessageSquare size={48} />}
            title="No reviews"
            description="Platform reviews from all restaurants will appear here"
          />
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <div key={review.id} className="bg-surface-light rounded-2xl border border-border-light p-5">
                <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                  <div className="flex items-start gap-4 flex-1 min-w-0">
                    <Avatar src={review.customerAvatar} name={review.customerName} size="lg" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <p className="font-semibold text-base">{review.customerName}</p>
                        <Badge variant={review.isVisible ? "success" : "warning"}>
                          {review.isVisible ? "Visible" : "Hidden"}
                        </Badge>
                        {review.isVerified && (
                          <Badge variant="primary">
                            <ShieldCheck size={12} className="mr-1" />
                            Verified
                          </Badge>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-sm text-text-secondary mb-2">
                        <span className="inline-flex items-center gap-1">
                          <Store size={13} /> {review.restaurantName}
                        </span>
                        {review.customerPhone && <span>· {review.customerPhone}</span>}
                        {review.customerEmail && <span>· {review.customerEmail}</span>}
                        {review.orderNumber && <span>· Order #{review.orderNumber}</span>}
                        {review.orderType && <span>· {review.orderType.replace("_", " ")}</span>}
                      </div>

                      <div className="flex items-center gap-1 mb-3">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} size={14} className={i < review.rating ? "fill-yellow-400 text-yellow-400" : "text-border-light"} />
                        ))}
                        <span className="text-sm font-medium ml-2">{review.rating.toFixed(1)}</span>
                      </div>

                      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 mb-4">
                        <div className="rounded-xl bg-bg-light p-3">
                          <p className="text-[11px] uppercase tracking-wide text-text-secondary mb-1">Review ID</p>
                          <p className="text-sm font-medium break-all">{review.id}</p>
                        </div>
                        {review.orderId && (
                          <div className="rounded-xl bg-bg-light p-3">
                            <p className="text-[11px] uppercase tracking-wide text-text-secondary mb-1">Order ID</p>
                            <p className="text-sm font-medium break-all">{review.orderId}</p>
                          </div>
                        )}
                        {review.menuItemId && (
                          <div className="rounded-xl bg-bg-light p-3">
                            <p className="text-[11px] uppercase tracking-wide text-text-secondary mb-1">Menu Item ID</p>
                            <p className="text-sm font-medium break-all">{review.menuItemId}</p>
                          </div>
                        )}
                        {review.customerId && (
                          <div className="rounded-xl bg-bg-light p-3">
                            <p className="text-[11px] uppercase tracking-wide text-text-secondary mb-1">Customer ID</p>
                            <p className="text-sm font-medium break-all">{review.customerId}</p>
                          </div>
                        )}
                        {review.restaurantId && (
                          <div className="rounded-xl bg-bg-light p-3">
                            <p className="text-[11px] uppercase tracking-wide text-text-secondary mb-1">Restaurant ID</p>
                            <p className="text-sm font-medium break-all">{review.restaurantId}</p>
                          </div>
                        )}
                        <div className="rounded-xl bg-bg-light p-3">
                          <p className="text-[11px] uppercase tracking-wide text-text-secondary mb-1">Created</p>
                          <p className="text-sm font-medium">{new Date(review.createdAt).toLocaleString()}</p>
                        </div>
                        {review.updatedAt && (
                          <div className="rounded-xl bg-bg-light p-3">
                            <p className="text-[11px] uppercase tracking-wide text-text-secondary mb-1">Updated</p>
                            <p className="text-sm font-medium">{new Date(review.updatedAt).toLocaleString()}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-start xl:items-end gap-3 shrink-0">
                    <span className="text-xs text-text-secondary">
                      {formatDistanceToNow(new Date(review.createdAt), { addSuffix: true })}
                    </span>
                    <div className="min-w-[220px] rounded-xl border border-border-light p-3">
                      <Switch
                        checked={review.isVisible}
                        onChange={(checked) => handleVisibilityToggle(review, checked)}
                        disabled={updatingVisibilityId === review.id}
                        label={review.isVisible ? "Review visible" : "Review hidden"}
                        description="Control whether this review affects public listing and rating."
                      />
                    </div>
                    <button
                      onClick={() => setDeleteId(review.id)}
                      className="p-1.5 rounded-lg text-text-secondary hover:text-danger hover:bg-danger/10 transition-colors"
                      title="Remove review"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <div className="grid gap-4 xl:grid-cols-[1.3fr_0.7fr] mt-2">
                  <div className="space-y-4">
                    {review.menuItemName && (
                      <div className="rounded-xl border border-primary/10 bg-primary/5 p-3">
                        <p className="text-[11px] uppercase tracking-wide text-text-secondary mb-2">Dish Feedback</p>
                        <div className="flex items-center gap-3">
                          {review.menuItemImage ? (
                            <img src={review.menuItemImage} alt={review.menuItemName} className="w-14 h-14 rounded-xl object-cover" />
                          ) : (
                            <div className="w-14 h-14 rounded-xl bg-white flex items-center justify-center border border-border-light">
                              <Hash size={18} className="text-text-secondary" />
                            </div>
                          )}
                          <div>
                            <p className="font-semibold">{review.menuItemName}</p>
                            {review.menuItemId && (
                              <p className="text-xs text-text-secondary break-all">ID: {review.menuItemId}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {review.comment && (
                      <div className="rounded-xl bg-bg-light p-4">
                        <p className="text-[11px] uppercase tracking-wide text-text-secondary mb-2">Customer Review</p>
                        <p className="text-sm text-text-primary leading-relaxed">{review.comment}</p>
                      </div>
                    )}

                    {review.orderItems.length > 0 && (
                      <div className="rounded-xl bg-bg-light p-4">
                        <p className="text-[11px] uppercase tracking-wide text-text-secondary mb-2">Items In The Order</p>
                        <div className="flex flex-wrap gap-1.5">
                          {review.orderItems.map((item, index) => (
                            <Badge key={`${review.id}-${item}-${index}`} variant="default">{item}</Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {review.reply && (
                      <div className="bg-bg-light rounded-lg p-4 border-l-2 border-primary">
                        <p className="text-xs font-semibold text-primary mb-1">
                          Restaurant Reply
                          {review.repliedAt && (
                            <span className="font-normal text-text-secondary ml-1">
                              · {formatDistanceToNow(new Date(review.repliedAt), { addSuffix: true })}
                            </span>
                          )}
                        </p>
                        <p className="text-sm text-text-secondary">{review.reply}</p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div className="rounded-xl bg-bg-light p-4">
                      <p className="text-[11px] uppercase tracking-wide text-text-secondary mb-2">Customer Snapshot</p>
                      <div className="flex items-center gap-3 mb-3">
                        <Avatar src={review.customerAvatar} name={review.customerName} size="md" />
                        <div>
                          <p className="font-medium">{review.customerName}</p>
                          <p className="text-xs text-text-secondary">{review.customerPhone || review.customerEmail || "No contact info"}</p>
                        </div>
                      </div>
                      {review.customerEmail && <p className="text-xs text-text-secondary break-all">{review.customerEmail}</p>}
                    </div>

                    <div className="rounded-xl bg-bg-light p-4">
                      <p className="text-[11px] uppercase tracking-wide text-text-secondary mb-2">Moderation Flags</p>
                      <div className="flex flex-wrap gap-2">
                        <Badge variant={review.isVisible ? "success" : "warning"}>
                          {review.isVisible ? <Eye size={12} className="mr-1" /> : <EyeOff size={12} className="mr-1" />}
                          {review.isVisible ? "Public" : "Hidden"}
                        </Badge>
                        {review.isVerified && <Badge variant="primary">Verified Purchase</Badge>}
                        {review.images.length > 0 && (
                          <Badge variant="info">
                            <ImageIcon size={12} className="mr-1" />
                            {review.images.length} photo{review.images.length > 1 ? "s" : ""}
                          </Badge>
                        )}
                      </div>
                    </div>

                    {review.images.length > 0 && (
                      <div className="rounded-xl bg-bg-light p-4">
                        <p className="text-[11px] uppercase tracking-wide text-text-secondary mb-2">Review Photos</p>
                        <div className="grid grid-cols-2 gap-2">
                          {review.images.map((image, index) => (
                            <a key={`${review.id}-image-${index}`} href={image} target="_blank" rel="noreferrer" className="block">
                              <img src={image} alt={`Review ${review.id} ${index + 1}`} className="w-full h-28 rounded-xl object-cover border border-border-light" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-4">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
                <span className="text-sm text-text-secondary">Page {page} of {totalPages}</span>
                <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
              </div>
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Remove Review?"
        description="This review will be permanently deleted and the restaurant's rating will be recalculated."
        confirmText="Remove"
        variant="danger"
      />
    </div>
  );
}
