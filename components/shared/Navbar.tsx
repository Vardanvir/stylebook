"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { logout } from "@/lib/firebase/auth";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase/config";
import { collection, query, where, getDocs } from "firebase/firestore";

export default function Navbar() {
  const { user, role, setUser, setRole } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();
  const [hasSalon, setHasSalon] = useState(false);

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

  const navItems = [
    { label: "Home", href: "/" },
    { label: "About", href: "#about" },
    { label: "Services", href: "#services" },
    { label: "Contact", href: "#contact" },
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

       {!user && (
          <div className="hidden md:flex items-center gap-6">
          <Link href="/" className="text-gray-300 hover:text-[#E8714A] text-sm transition-colors">
            Home
          </Link>
          <Link href="#about" className="text-gray-300 hover:text-[#E8714A] text-sm transition-colors">
            About
          </Link>
          <Link href="#services" className="text-gray-300 hover:text-[#E8714A] text-sm transition-colors">
            Services
          </Link>
          <Link href="#contact" className="text-gray-300 hover:text-[#E8714A] text-sm transition-colors">
            Contact
          </Link>
          </div>
    )}
    
        <div className="flex items-center gap-3">
          {user ? (
            <button
              onClick={handleLogout}
              className="border border-white/30 hover:border-[#E8714A] text-white hover:text-[#E8714A] px-5 py-2 rounded-full text-sm font-medium transition-all"
            >
              Sign out
            </button>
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
            </>
          )}
        </div>
      </div>
    </nav>
  );
}