"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import Dashboard from "@/components/dashboard";
import { useAuth } from "@/context/AuthContext";

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <main className="loading-screen">
        <div className="loader" />
        <p>Verifying your account...</p>
      </main>
    );
  }

  return <Dashboard />;
}