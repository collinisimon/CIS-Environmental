"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Leaf } from "@/app/components/nature";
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
    return <main className="session-loading"><Leaf /><p>{error ? <span role="alert">{error}</span> : "Getting your green space ready…"}</p></main>;
  }

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <aside className="sidebar">
        <Link href="/" className="brand"><span className="brand-mark"><Leaf /></span><span>CIS<span className="brand-subtitle">ENVIRONMENTAL</span></span></Link>
        <p className="nav-caption">YOUR GREEN SPACE</p>
        <nav aria-label="Main navigation" className="main-nav">
          {tabs.map((tab, index) => {
            const active = tab.href === "/" ? pathname === "/" : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
            return <Link key={tab.href} href={tab.href} aria-current={active ? "page" : undefined} className={active ? "active" : ""}>
              <span aria-hidden="true" className="nav-symbol">{["◫", "↗", "◎"][index]}</span>{tab.label}<span className="nav-arrow" aria-hidden="true">↗</span>
            </Link>;
          })}
        </nav>
        <div className="sidebar-note"><Leaf /><p>A lighter footprint.<br />A brighter tomorrow.</p><span>One everyday choice at a time.</span></div>
        <button onClick={signOut} className="sign-out">Sign out <span aria-hidden="true">↗</span></button>
      </aside>
      <div className="app-content">
        <header className="topbar"><span>Your personal sustainability companion</span><span className="earth-badge"><span /> Growing a greener everyday</span></header>
        {error && <p role="alert" className="px-8 py-3 text-red-600">{error}</p>}
        <div id="main-content" tabIndex={-1}>{children}</div>
        <footer className="app-footer"><span>CIS Environmental</span><span>Progress begins with the everyday.</span><Leaf /></footer>
      </div>
    </div>
  );
}
