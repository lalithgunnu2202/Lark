"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";
import { Button, type ButtonSize } from "@/components/ui/button";

interface LogoutButtonProps {
  size?: ButtonSize;
}

export function LogoutButton({ size = "md" }: LogoutButtonProps) {
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleLogout(): Promise<void> {
    setIsSigningOut(true);
    try {
      await signOut({ callbackUrl: "/admin/login" });
    } catch {
      setIsSigningOut(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size={size}
      disabled={isSigningOut}
      onClick={handleLogout}
    >
      <LogOut className="h-4 w-4" aria-hidden="true" />
      <span>{isSigningOut ? "Signing out..." : "Sign out"}</span>
    </Button>
  );
}
