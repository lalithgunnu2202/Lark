"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LogoutButton() {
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
      size="md"
      disabled={isSigningOut}
      onClick={handleLogout}
    >
      <LogOut className="h-4 w-4" aria-hidden="true" />
      <span>{isSigningOut ? "Signing out..." : "Sign out"}</span>
    </Button>
  );
}
