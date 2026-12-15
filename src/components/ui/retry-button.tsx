"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface RetryButtonProps {
  label?: string;
}

export function RetryButton({ label = "Try again" }: RetryButtonProps) {
  const router = useRouter();
  const [isRefreshing, setIsRefreshing] = useState(false);

  function handleRetry(): void {
    setIsRefreshing(true);
    router.refresh();
    setTimeout(() => {
      setIsRefreshing(false);
    }, 600);
  }

  return (
    <Button
      type="button"
      variant="primary"
      size="sm"
      disabled={isRefreshing}
      onClick={handleRetry}
    >
      <RefreshCw
        className={isRefreshing ? "h-4 w-4 animate-spin" : "h-4 w-4"}
        aria-hidden="true"
      />
      <span>{isRefreshing ? "Retrying..." : label}</span>
    </Button>
  );
}
