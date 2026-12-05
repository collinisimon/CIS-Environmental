"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const tabs = [
  { href: "/", label: "Dashboard" },
  { href: "/vehicles", label: "Vehicles" },
  { href: "/goals", label: "Goals" },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [authenticated, setAuthenticated] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function checkSession() {
      try {
        const { data: { user }, error } = await supabase.auth.getUser();
        if (!active) return;
        if (error || !user) {
          router.replace("/login");
          return;
        }
        setAuthenticated(true);
      } catch {
        if (active) setError("Unable to check your session. Please reload to try again.");
      }
    }
    void checkSession();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setAuthenticated(false);
        router.replace("/login");
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router]);

  async function signOut() {
    setError("");
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        setError(error.message);
        return;
      }
      router.replace("/login");
    } catch {
      setError("Unable to sign out. Please try again.");
    }
  }

  if (!authenticated) {
    return <main className="session-loading"><p>{error ? <span role="alert">{error}</span> : "Checking your session…"}</p></main>;
  }

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <aside className="sidebar">
        <Link href="/" className="brand">CIS Environmental</Link>
        <nav aria-label="Main navigation" className="main-nav">
          {tabs.map((tab) => {
            const active = tab.href === "/" ? pathname === "/" : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
            return <Link key={tab.href} href={tab.href} aria-current={active ? "page" : undefined} className={active ? "active" : ""}>
              {tab.label}
            </Link>;
          })}
        </nav>
        <button onClick={signOut} className="sign-out">Sign out</button>
      </aside>
      <div className="app-content">
        {error && <p role="alert" className="px-8 py-3 text-red-600">{error}</p>}
        <div id="main-content" tabIndex={-1}>{children}</div>
      </div>
    </div>
  );
}
