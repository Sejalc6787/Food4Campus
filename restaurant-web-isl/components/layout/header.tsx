"use client";

import { Bell, Search, Check, Clock, Volume2 } from "lucide-react";
import { useAuthStore } from "@/lib/stores/auth-store";
import { useLayoutStore } from "@/lib/stores/layout-store";
import { useState, useEffect, useRef } from "react";
import { api } from "@/lib/api/client";
import {
  getAudioUnlockState,
  isNotificationSoundEnabled,
  playOrderAlertSound,
  subscribeAudioUnlockState,
  unlockNotificationSound,
} from "@/lib/realtime/notification-sound";
import { formatDistanceToNow } from "date-fns";

interface HeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

interface Notification {
  id: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
  data?: any;
}

export function Header({ title, subtitle, actions }: HeaderProps) {
  const { user } = useAuthStore();
  const { toggleMobileSidebar } = useLayoutStore();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [loading, setLoading] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(() => getAudioUnlockState().blocked);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return subscribeAudioUnlockState(() => {
      setAudioBlocked(getAudioUnlockState().blocked);
    });
  }, []);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await api.get<{ data: Notification[] }>("/admin/notifications");
      setNotifications(res.data);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === "ADMIN" || user?.role === "SUPER_ADMIN") {
      fetchNotifications();
      // Poll every 1 minute
      const interval = setInterval(fetchNotifications, 60000);
      return () => clearInterval(interval);
    }
  }, [user]);

  useEffect(() => {
    const handleRealtimeNotification = (event: Event) => {
      const detail = (event as CustomEvent<Notification>).detail;
      if (!detail?.id) return;

      setNotifications((prev) => [
        detail,
        ...prev.filter((notification) => notification.id !== detail.id),
      ].slice(0, 50));
    };

    window.addEventListener(
      "dharfar:order-notification",
      handleRealtimeNotification,
    );

    return () => {
      window.removeEventListener(
        "dharfar:order-notification",
        handleRealtimeNotification,
      );
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const markAsRead = async (id: string) => {
    try {
      if (id.startsWith("realtime-")) {
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
        return;
      }
      await api.put(`/admin/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <header className="flex items-center justify-between gap-2 sm:gap-4 h-16 px-4 sm:px-6 border-b border-border-light bg-surface-light/80 backdrop-blur-sm sticky top-0 z-30">
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
        <button 
          type="button"
          aria-label="Open navigation menu"
          onClick={toggleMobileSidebar} 
          className="md:hidden shrink-0 p-2 -ml-2 rounded-lg hover:bg-border-light text-text-secondary"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>
        </button>
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold truncate">{title}</h1>
          {subtitle && <p className="text-xs text-text-secondary truncate">{subtitle}</p>}
        </div>
      </div>
      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
        {audioBlocked && isNotificationSoundEnabled() && (
          <button
            type="button"
            onClick={async () => {
              await unlockNotificationSound({ replayMissed: false });
              await playOrderAlertSound({ force: true });
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-warning/40 bg-warning/10 px-2.5 py-1.5 text-xs font-semibold text-warning hover:bg-warning/20 transition-colors"
            title="Enable browser audio for incoming order alerts"
          >
            <Volume2 size={14} />
            <span className="hidden sm:inline">Enable Sound</span>
          </button>
        )}
        {actions}
        <div className="relative" ref={dropdownRef}>
          <button 
            type="button"
            aria-label="Notifications"
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 rounded-lg hover:bg-surface-light text-text-secondary relative transition-colors"
          >
            <Bell size={20} />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-danger text-[10px] text-white flex items-center justify-center font-bold">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="fixed inset-x-4 top-[4.25rem] sm:inset-x-auto sm:absolute sm:right-0 sm:top-auto sm:mt-2 sm:w-80 bg-surface-light border border-border-light rounded-xl shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="p-4 border-b border-border-light flex items-center justify-between bg-white/50">
                <h3 className="font-bold text-sm">Notifications</h3>
                <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
                  {unreadCount} Unread
                </span>
              </div>
              <div className="max-h-96 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-8 text-center text-text-secondary text-xs">
                    No notifications yet
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div 
                      key={n.id} 
                      onClick={() => !n.isRead && markAsRead(n.id)}
                      className={`p-4 border-b border-border-light last:border-0 hover:bg-white/40 transition-colors cursor-pointer relative ${!n.isRead ? "bg-primary/[0.02]" : ""}`}
                    >
                      {!n.isRead && (
                        <div className="absolute left-2 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-primary" />
                      )}
                      <div className="pl-2">
                        <p className={`text-xs font-semibold ${!n.isRead ? "text-text-primary" : "text-text-secondary"}`}>
                          {n.title}
                        </p>
                        <p className="text-[11px] text-text-secondary mt-1 leading-relaxed">
                          {n.body}
                        </p>
                        <div className="flex items-center gap-1 mt-2 text-[9px] text-text-muted">
                          <Clock size={10} />
                          {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="p-2 border-t border-border-light bg-white/50 text-center">
                <button 
                  onClick={() => setShowNotifications(false)}
                  className="text-[11px] text-primary font-medium hover:underline"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
        {user && (
          <div className="flex items-center gap-2 pl-2 sm:pl-3 border-l border-border-light">
            <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold shrink-0">
              {user.name?.[0] || "U"}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  breadcrumbs?: Array<{ label: string; href?: string }>;
}

export function PageHeader({ title, description, actions, breadcrumbs }: PageHeaderProps) {
  return (
    <div className="mb-6">
      {breadcrumbs && (
        <nav className="flex flex-wrap items-center gap-1.5 text-xs text-text-secondary mb-2">
          {breadcrumbs.map((crumb, i) => (
            <span key={i} className="flex items-center gap-1.5">
              {i > 0 && <span>/</span>}
              {crumb.href ? (
                <a href={crumb.href} className="hover:text-primary">{crumb.label}</a>
              ) : (
                <span className="text-text-primary font-medium">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-xl sm:text-2xl font-bold break-words">{title}</h2>
          {description && <p className="text-sm text-text-secondary mt-1">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
      </div>
    </div>
  );
}
