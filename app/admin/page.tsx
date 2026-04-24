"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { toast } from "sonner";
import { motion } from "framer-motion";

interface Salon {
  id: string;
  name: string;
  city: string;
  status: string;
  ownerId: string;
}

interface User {
  uid: string;
  email: string;
  displayName: string;
  role: string;
}

export default function AdminPage() {
  const { user, role, loading } = useAuthStore();
  const router = useRouter();
  const [salons, setSalons] = useState<Salon[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [fetching, setFetching] = useState(true);
  const [activeTab, setActiveTab] = useState<"salons" | "users">("salons");

  useEffect(() => {
    if (!loading && !user) router.push("/login");
    if (!loading && role !== "admin") router.push("/browse");
  }, [user, role, loading, router]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { db } = await import("@/lib/firebase/config");
        const { collection, getDocs } = await import("firebase/firestore");
        const salonsSnap = await getDocs(collection(db, "salons"));
        setSalons(salonsSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Salon)));
        const usersSnap = await getDocs(collection(db, "users"));
        setUsers(usersSnap.docs.map((d) => ({ ...d.data() } as User)));
      } catch (error) {
        console.error(error);
      } finally {
        setFetching(false);
      }
    };
    if (user && role === "admin") fetchData();
  }, [user, role]);

  const handleSalonStatus = async (salonId: string, status: string) => {
    try {
      const { db } = await import("@/lib/firebase/config");
      const { doc, updateDoc } = await import("firebase/firestore");
      await updateDoc(doc(db, "salons", salonId), { status });
      setSalons((prev) =>
        prev.map((s) => (s.id === salonId ? { ...s, status } : s))
      );
      toast.success(`Salon ${status}!`);
    } catch (error) {
      console.error(error);
      toast.error("Failed to update salon");
    }
  };

  const handleDeleteUser = async (uid: string) => {
    try {
      const { db } = await import("@/lib/firebase/config");
      const { doc, deleteDoc } = await import("firebase/firestore");
      await deleteDoc(doc(db, "users", uid));
      setUsers((prev) => prev.filter((u) => u.uid !== uid));
      toast.success("User removed");
    } catch (error) {
      console.error(error);
      toast.error("Failed to remove user");
    }
  };

  const statusColors: Record<string, string> = {
    pending: "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20",
    approved: "bg-green-500/10 text-green-400 border border-green-500/20",
    rejected: "bg-red-500/10 text-red-400 border border-red-500/20",
  };

  const stats = [
    { label: "Total salons", value: salons.length, color: "text-white" },
    { label: "Pending approval", value: salons.filter((s) => s.status === "pending").length, color: "text-yellow-400" },
    { label: "Approved", value: salons.filter((s) => s.status === "approved").length, color: "text-green-400" },
    { label: "Total users", value: users.length, color: "text-[#E8714A]" },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <div className="relative py-16 px-6 overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=1600&q=80"
            alt="hero"
            className="w-full h-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0a]/50 to-[#0a0a0a]" />
        </div>
        <div className="relative max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-0.5 bg-[#E8714A]" />
              <span className="text-sm tracking-widest text-gray-400 uppercase">
                Super Admin
              </span>
            </div>
            <h2 className="text-4xl font-serif font-bold text-white mb-2">
              Admin <span className="text-[#E8714A]">Panel</span>
            </h2>
            <p className="text-gray-500">
              Manage salons, users and platform settings
            </p>
          </motion.div>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-6 py-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          {stats.map((stat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-white/5 rounded-2xl p-6 border border-white/10"
            >
              <p className="text-gray-500 text-sm">{stat.label}</p>
              <p className={`text-3xl font-bold mt-1 ${stat.color}`}>
                {stat.value}
              </p>
            </motion.div>
          ))}
        </div>

        <div className="flex gap-3 mb-8">
          {["salons", "users"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as "salons" | "users")}
              className={`px-6 py-2 rounded-full text-sm font-medium transition-all capitalize ${
                activeTab === tab
                  ? "bg-[#E8714A] text-white"
                  : "border border-white/20 text-gray-400 hover:border-[#E8714A] hover:text-white"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {fetching ? (
          <div className="text-center py-20">
            <div className="animate-spin w-8 h-8 border-4 border-[#E8714A] border-t-transparent rounded-full mx-auto" />
          </div>
        ) : activeTab === "salons" ? (
          <div className="space-y-4">
            {salons.map((salon, i) => (
              <motion.div
                key={salon.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="bg-white/5 rounded-2xl p-6 border border-white/10 flex items-center justify-between"
              >
                <div>
                  <h4 className="font-serif font-bold text-white">
                    {salon.name}
                  </h4>
                  <p className="text-gray-500 text-sm mt-1">📍 {salon.city}</p>
                  <span
                    className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-medium ${
                      statusColors[salon.status]
                    }`}
                  >
                    {salon.status}
                  </span>
                </div>
                <div className="flex gap-2">
                  {salon.status !== "approved" && (
                    <button
                      onClick={() => handleSalonStatus(salon.id, "approved")}
                      className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-xl text-sm font-medium transition-all"
                    >
                      Approve
                    </button>
                  )}
                  {salon.status !== "rejected" && (
                    <button
                      onClick={() => handleSalonStatus(salon.id, "rejected")}
                      className="border border-red-500/30 hover:border-red-500 text-red-400 px-4 py-2 rounded-xl text-sm font-medium transition-all"
                    >
                      Reject
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {users.map((u, i) => (
              <motion.div
                key={u.uid}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="bg-white/5 rounded-2xl p-6 border border-white/10 flex items-center justify-between"
              >
                <div>
                  <h4 className="font-serif font-bold text-white">
                    {u.displayName}
                  </h4>
                  <p className="text-gray-500 text-sm mt-1">{u.email}</p>
                  <span className="inline-block mt-2 px-3 py-1 bg-[#E8714A]/10 text-[#E8714A] border border-[#E8714A]/20 rounded-full text-xs font-medium">
                    {u.role}
                  </span>
                </div>
                {u.role !== "admin" && (
                  <button
                    onClick={() => handleDeleteUser(u.uid)}
                    className="border border-red-500/30 hover:border-red-500 text-red-400 px-4 py-2 rounded-xl text-sm font-medium transition-all"
                  >
                    Remove
                  </button>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}