"use client";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { shouldSyncUser } from "@/lib/auth/sync";

export function UserSync() {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const [syncedUserId, setSyncedUserId] = useState<string | null>(null);
  const syncAttempts = useRef(0);
  const lastAttemptedUserId = useRef<string | null>(null);

  useEffect(() => {
    if (shouldSyncUser(isLoaded, isSignedIn ?? false, userId, syncedUserId)) {
      if (lastAttemptedUserId.current !== userId) {
        lastAttemptedUserId.current = userId || null;
        syncAttempts.current = 0;
      }

      const attemptSync = async () => {
        if (syncAttempts.current >= 3) {
          return; // Avoid infinite retry loops
        }
        
        syncAttempts.current += 1;

        try {
          const res = await fetch("/api/auth/sync-user", { method: "POST" });
          if (res.ok) {
            setSyncedUserId(userId || null);
          } else {
            if (syncAttempts.current >= 3) {
              console.error("Failed to sync user: status", res.status);
            } else {
              console.warn(`User sync pending (attempt ${syncAttempts.current}/3), retrying in 2s...`);
            }
            setTimeout(attemptSync, 2000);
          }
        } catch (err) {
          if (syncAttempts.current >= 3) {
            console.error("Failed to sync user:", err);
          } else {
            console.warn(`User sync pending (attempt ${syncAttempts.current}/3), retrying in 2s...`, err);
          }
          setTimeout(attemptSync, 2000);
        }
      };

      attemptSync();
    }
  }, [isLoaded, isSignedIn, userId, syncedUserId]);

  return null;
}
