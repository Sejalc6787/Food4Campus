"use client";

import { Badge, Button } from "@/components/ui";
import { Edit2, Eye, EyeOff, Trash2 } from "lucide-react";

interface MenuItemCardProps {
  name: string;
  description?: string;
  price: number;
  imageUrl?: string;
  isVeg?: boolean;
  isAvailable?: boolean;
  prepTime?: number;
  category?: string;
  currencySymbol?: string;
  onEdit?: () => void;
  onDelete?: () => void;
  onToggleAvailability?: () => void;
}

export function MenuItemCard({
  name,
  description,
  price,
  imageUrl,
  isVeg,
  isAvailable = true,
  prepTime,
  category,
  currencySymbol = "₹",
  onEdit,
  onDelete,
  onToggleAvailability,
}: MenuItemCardProps) {
  return (
    <div className={`bg-surface-light rounded-xl border border-border-light overflow-hidden transition-opacity ${!isAvailable ? "opacity-60" : ""}`}>
      {/* Image */}
      <div className="h-32 bg-bg-light relative">
        {imageUrl ? (
          <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-text-secondary/30 text-3xl font-bold">
            {name.charAt(0)}
          </div>
        )}
        {isVeg !== undefined && (
          <span className={`absolute top-2 left-2 w-4 h-4 rounded-sm border-2 flex items-center justify-center ${
            isVeg ? "border-green-600" : "border-red-600"
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${isVeg ? "bg-green-600" : "bg-red-600"}`} />
          </span>
        )}
        {!isAvailable && (
          <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
            <Badge variant="danger">Unavailable</Badge>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-3">
        <div className="flex items-start justify-between mb-1">
          <h3 className="font-semibold text-sm leading-tight">{name}</h3>
          <span className="font-bold text-sm text-primary whitespace-nowrap ml-2">{currencySymbol}{price}</span>
        </div>
        {description && <p className="text-xs text-text-secondary line-clamp-2 mb-2">{description}</p>}
        <div className="flex items-center gap-2 text-xs text-text-secondary mb-3">
          {category && <span className="bg-bg-light px-1.5 py-0.5 rounded">{category}</span>}
          {prepTime && <span>{prepTime} min</span>}
        </div>

        {/* Actions */}
        <div className="flex gap-1.5">
          {onToggleAvailability && (
            <Button variant="ghost" size="sm" onClick={onToggleAvailability}>
              {isAvailable ? <EyeOff size={14} /> : <Eye size={14} />}
            </Button>
          )}
          {onEdit && (
            <Button variant="ghost" size="sm" onClick={onEdit}><Edit2 size={14} /></Button>
          )}
          {onDelete && (
            <Button variant="ghost" size="sm" onClick={onDelete}><Trash2 size={14} className="text-red-500" /></Button>
          )}
        </div>
      </div>
    </div>
  );
}
