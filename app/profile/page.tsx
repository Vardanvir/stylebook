"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { logout } from "@/lib/firebase/auth";
import Link from "next/link";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { motion } from "framer-motion";

export default function ProfilePage() {
  const { user, role, loading, setUser, setRole } = useAuthStore();
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading, router]);

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) return;
      const docRef = doc(db, "users", user.uid);
      const snapshot = await getDoc(docRef);
      if (snapshot.exists()) {
        const data = snapshot.data();
        setDisplayName(data.displayName || "");
        setPhone(data.phone || "");
      }
    };
    if (user) fetchProfile();
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, "users", user.uid), { displayName, phone });
      toast.success("Profile updated!");
    } catch (error) {
      console.error(error);
      toast.error("Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setRole(null);
    router.push("/");
  };

  const quickLinks = [
    { href: "/history", label: "My Bookings", icon: "📅" },
    { href: "/browse", label: "Browse Salons", icon: "✂️" },
    ...(role === "salon"
      ? [
          { href: "/dashboard", label: "Salon Dashboard", icon: "🏪" },
          { href: "/stylists", label: "Manage Stylists", icon: "👤" },
        ]
      : []),
    ...(role === "admin"
      ? [{ href: "/admin", label: "Admin Panel", icon: "⚙️" }]
      : []),
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <div className="relative py-16 px-6 overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1600&q=80"
            alt="hero"
            className="w-full h-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0a]/50 to-[#0a0a0a]" />
        </div>
        <div className="relative max-w-2xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-6"
          >
            <div className="w-20 h-20 rounded-full bg-[#E8714A] flex items-center justify-center text-white text-3xl font-serif font-bold">
              {displayName?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <div>
              <h2 className="text-3xl font-serif font-bold text-white">
                {displayName || "Your Profile"}
              </h2>
              <p className="text-gray-500 mt-1">{user?.email}</p>
              <span className="inline-block mt-2 px-3 py-1 bg-[#E8714A]/10 text-[#E8714A] border border-[#E8714A]/20 rounded-full text-xs font-medium">
                {role}
              </span>
            </div>
          </motion.div>
        </div>
      </div>

      <main className="max-w-2xl mx-auto px-6 py-10 space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white/5 rounded-2xl p-6 border border-white/10 space-y-5"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="w-6 h-0.5 bg-[#E8714A]" />
            <h3 className="text-lg font-serif font-bold text-white">
              Edit Profile
            </h3>
          </div>
          <div>
            <Label className="text-gray-300 mb-2 block">Display Name</Label>
            <Input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="bg-white/10 border-white/20 text-white focus:border-[#E8714A] rounded-xl h-12"
            />
          </div>
          <div>
            <Label className="text-gray-300 mb-2 block">Phone Number</Label>
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="bg-white/10 border-white/20 text-white placeholder:text-gray-600 focus:border-[#E8714A] rounded-xl h-12"
            />
          </div>
          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full bg-[#E8714A] hover:bg-[#d4613a] disabled:opacity-50 text-white py-3 rounded-xl font-medium transition-all"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white/5 rounded-2xl p-6 border border-white/10"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-6 h-0.5 bg-[#E8714A]" />
            <h3 className="text-lg font-serif font-bold text-white">
              Quick Links
            </h3>
          </div>
          <div className="space-y-2">
            {quickLinks.map((link) => (
              <Link key={link.href} href={link.href}>
                <div className="flex items-center gap-3 p-3 rounded-xl border border-white/10 hover:border-[#E8714A]/50 hover:bg-white/5 transition-all cursor-pointer">
                  <span>{link.icon}</span>
                  <span className="text-gray-300 text-sm">{link.label}</span>
                  <span className="ml-auto text-gray-600">→</span>
                </div>
              </Link>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <button
            onClick={handleLogout}
            className="w-full border border-red-500/30 hover:border-red-500 text-red-400 hover:text-red-300 py-3 rounded-xl font-medium transition-all"
          >
            Sign Out
          </button>
        </motion.div>
      </main>
    </div>
  );
}