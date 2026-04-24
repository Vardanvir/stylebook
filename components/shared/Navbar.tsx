"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { logout } from "@/lib/firebase/auth";

export default function Navbar() {
  const { user, role, setUser, setRole } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setRole(null);
    router.push("/");
  };

/*  const customerLinks = [
    { href: "/browse", label: "Browse" },
    { href: "/history", label: "My Bookings" },
    { href: "/profile", label: "Profile" },
  ];

  const salonLinks = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/stylists", label: "My Stylists" },
    { href: "/salon/register", label: "Register Salon" },
    { href: "/profile", label: "Profile" },
  ];

  const adminLinks = [
    { href: "/admin", label: "Admin Panel" },
    { href: "/profile", label: "Profile" },
  ];

  */
 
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
  { href: "/salon/register", label: "Register Salon" },
  { href: "/profile", label: "Profile" },
  { href: "/settings", label: "Settings" },
];

const adminLinks = [
  { href: "/admin", label: "Admin Panel" },
  { href: "/profile", label: "Profile" },
  { href: "/settings", label: "Settings" },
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
        <Link href={user ? (role === "admin" ? "/admin" : role === "salon" ? "/dashboard" : "/browse") : "/"}>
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
            {["Home", "About", "Services", "Contact"].map((item) => (
              <span
                key={item}
                className="text-gray-300 hover:text-white text-sm cursor-pointer transition-colors"
              >
                {item}
              </span>
            ))}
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