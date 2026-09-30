"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { logout } from "@/lib/firebase/auth";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase/config";
import { collection, query, where, getDocs } from "firebase/firestore";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";

export default function Navbar() {
  const { user, role, setUser, setRole } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();
  const [hasSalon, setHasSalon] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const checkSalon = async () => {
      if (!user || role !== "salon") return;
      try {
        const q = query(
          collection(db, "salons"),
          where("ownerId", "==", user.uid)
        );
        const snapshot = await getDocs(q);
        setHasSalon(!snapshot.empty);
      } catch (error) {
        console.error(error);
      }
    };
    checkSalon();
  }, [user, role]);

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setRole(null);
    setMobileOpen(false);
    router.push("/");
  };

  const customerLinks = [
    { href: "/browse", label: "Browse" },
    { href: "/history", label: "My Bookings" },
    { href: "/profile", label: "Profile" },
    { href: "/settings", label: "Settings" },
  ];

  const salonLinks = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/stylists", label: "My Stylists" },
    { href: "/salon/media", label: "Media" },
    ...(!hasSalon ? [{ href: "/salon/register", label: "Register Salon" }] : []),
    { href: "/profile", label: "Profile" },
    { href: "/settings", label: "Settings" },
  ];

  const adminLinks = [
    { href: "/admin", label: "Admin Panel" },
    { href: "/profile", label: "Profile" },
    { href: "/settings", label: "Settings" },
  ];

  const guestLinks = [
    { href: "/", label: "Home" },
    { href: "#about", label: "About" },
    { href: "#services", label: "Services" },
    { href: "#contact", label: "Contact" },
  ];

  const links =
    role === "admin"
      ? adminLinks
      : role === "salon"
      ? salonLinks
      : customerLinks;

  return (
    <nav className="sticky top-0 z-50 bg-[#0a0a0a]/90 backdrop-blur-md border-b border-white/10">
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link
          href={
            user
              ? role === "admin"
                ? "/admin"
                : role === "salon"
                ? "/dashboard"
                : "/browse"
              : "/"
          }
        >
          <h1 className="text-2xl font-serif font-bold text-white">
            Style<span className="text-[#E8714A]">Book</span>
          </h1>
        </Link>

        {/* Desktop nav — authenticated */}
        {user && (
          <div className="hidden md:flex items-center gap-1">
            {links.map((link) => (
              <Link key={link.href} href={link.href}>
                <button
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                    pathname === link.href
                      ? "bg-[#E8714A] text-white"
                      : "text-gray-300 hover:text-white hover:bg-white/10"
                  }`}
                >
                  {link.label}
                </button>
              </Link>
            ))}
          </div>
        )}

        {/* Desktop nav — guest */}
        {!user && (
          <div className="hidden md:flex items-center gap-6">
            {guestLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-gray-300 hover:text-[#E8714A] text-sm transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </div>
        )}

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <button
                onClick={handleLogout}
                className="hidden md:inline-flex border border-white/30 hover:border-[#E8714A] text-white hover:text-[#E8714A] px-5 py-2 rounded-full text-sm font-medium transition-all"
              >
                Sign out
              </button>
              {/* Mobile hamburger — authenticated */}
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger asChild>
                  <button className="md:hidden text-white p-2 hover:bg-white/10 rounded-lg transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                  </button>
                </SheetTrigger>
                <SheetContent side="right" className="bg-[#0a0a0a] border-white/10 w-72 p-0">
                  <div className="flex flex-col h-full">
                    <div className="p-6 border-b border-white/10">
                      <h2 className="text-xl font-serif font-bold text-white">
                        Style<span className="text-[#E8714A]">Book</span>
                      </h2>
                      <p className="text-gray-500 text-sm mt-1">{user.email}</p>
                      <span className="inline-block mt-2 px-2 py-0.5 bg-[#E8714A]/10 text-[#E8714A] border border-[#E8714A]/20 rounded-full text-xs font-medium">
                        {role}
                      </span>
                    </div>
                    <div className="flex-1 py-4">
                      {links.map((link) => (
                        <Link
                          key={link.href}
                          href={link.href}
                          onClick={() => setMobileOpen(false)}
                        >
                          <div
                            className={`px-6 py-3 text-sm font-medium transition-all ${
                              pathname === link.href
                                ? "bg-[#E8714A]/10 text-[#E8714A] border-l-2 border-l-[#E8714A]"
                                : "text-gray-300 hover:text-white hover:bg-white/5"
                            }`}
                          >
                            {link.label}
                          </div>
                        </Link>
                      ))}
                    </div>
                    <div className="p-6 border-t border-white/10">
                      <button
                        onClick={handleLogout}
                        className="w-full border border-red-500/30 hover:border-red-500 text-red-400 hover:text-red-300 py-2 rounded-xl text-sm font-medium transition-all"
                      >
                        Sign Out
                      </button>
                    </div>
                  </div>
                </SheetContent>
              </Sheet>
            </>
          ) : (
            <>
              <Link href="/login">
                <button className="text-gray-300 hover:text-white text-sm transition-colors">
                  Sign in
                </button>
              </Link>
              <Link href="/register">
                <button className="bg-[#E8714A] hover:bg-[#d4613a] text-white px-6 py-2 rounded-full text-sm font-medium transition-all">
                  Book Now
                </button>
              </Link>
              {/* Mobile hamburger — guest */}
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger asChild>
                  <button className="md:hidden text-white p-2 hover:bg-white/10 rounded-lg transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                  </button>
                </SheetTrigger>
                <SheetContent side="right" className="bg-[#0a0a0a] border-white/10 w-72 p-0">
                  <div className="flex flex-col h-full">
                    <div className="p-6 border-b border-white/10">
                      <h2 className="text-xl font-serif font-bold text-white">
                        Style<span className="text-[#E8714A]">Book</span>
                      </h2>
                    </div>
                    <div className="flex-1 py-4">
                      {guestLinks.map((link) => (
                        <Link
                          key={link.href}
                          href={link.href}
                          onClick={() => setMobileOpen(false)}
                        >
                          <div className="px-6 py-3 text-sm font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-all">
                            {link.label}
                          </div>
                        </Link>
                      ))}
                    </div>
                    <div className="p-6 border-t border-white/10 space-y-3">
                      <Link href="/login" onClick={() => setMobileOpen(false)}>
                        <button className="w-full border border-white/20 hover:border-white text-gray-300 hover:text-white py-2 rounded-xl text-sm font-medium transition-all">
                          Sign In
                        </button>
                      </Link>
                      <Link href="/register" onClick={() => setMobileOpen(false)}>
                        <button className="w-full bg-[#E8714A] hover:bg-[#d4613a] text-white py-2 rounded-xl text-sm font-medium transition-all">
                          Book Now
                        </button>
                      </Link>
                    </div>
                  </div>
                </SheetContent>
              </Sheet>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}