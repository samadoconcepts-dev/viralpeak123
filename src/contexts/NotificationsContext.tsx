import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { formatNaira } from "@/lib/utils";

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: "order" | "wallet" | "system";
  read: boolean;
  timestamp: Date;
}

interface NotificationsContextType {
  notifications: Notification[];
  unreadCount: number;
  markRead: (id: string) => void;
  markAllRead: () => void;
  clearAll: () => void;
}

const NotificationsContext = createContext<NotificationsContextType>({
  notifications: [],
  unreadCount: 0,
  markRead: () => {},
  markAllRead: () => {},
  clearAll: () => {},
});

export const useNotifications = () => useContext(NotificationsContext);

export const NotificationsProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const addNotification = useCallback((n: Omit<Notification, "id" | "read" | "timestamp">) => {
    setNotifications((prev) => [
      {
        ...n,
        id: crypto.randomUUID(),
        read: false,
        timestamp: new Date(),
      },
      ...prev.slice(0, 49), // keep last 50
    ]);
  }, []);

  // Listen for order changes
  useEffect(() => {
    if (!user) return;

    const orderChannel = supabase
      .channel("order-notifications")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "orders", filter: `user_id=eq.${user.id}` },
        (payload) => {
          const newStatus = (payload.new as any).status;
          const service = (payload.new as any).service;
          const statusLabels: Record<string, string> = {
            processing: "is now being processed",
            completed: "has been completed",
            cancelled: "has been cancelled",
          };
          if (statusLabels[newStatus]) {
            addNotification({
              title: "Order Update",
              message: `${service} ${statusLabels[newStatus]}`,
              type: "order",
            });
          }
        }
      )
      .subscribe();

    const txChannel = supabase
      .channel("tx-notifications")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "transactions", filter: `user_id=eq.${user.id}` },
        (payload) => {
          const tx = payload.new as any;
          if (tx.type === "deposit") {
            addNotification({
              title: "Deposit Received",
              message: `₦${Number(tx.amount).toFixed(2)} added via ${tx.method}`,
              type: "wallet",
            });
          } else if (tx.type === "spend") {
            addNotification({
              title: "Order Payment",
              message: `₦${Math.abs(Number(tx.amount)).toFixed(2)} deducted for order`,
              type: "wallet",
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(orderChannel);
      supabase.removeChannel(txChannel);
    };
  }, [user, addNotification]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const clearAll = () => setNotifications([]);

  return (
    <NotificationsContext.Provider value={{ notifications, unreadCount, markRead, markAllRead, clearAll }}>
      {children}
    </NotificationsContext.Provider>
  );
};
