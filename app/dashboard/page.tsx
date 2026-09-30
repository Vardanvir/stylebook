"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { getBookingsBySalon, updateBookingStatusViaApi } from "@/lib/firebase/firestore";
import { Booking } from "@/types";
import Link from "next/link";
import { toast } from "sonner";
import { motion } from "framer-motion";

const statusColors: Record<string, string> = {
  pending: "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20",
  accepted: "bg-green-500/10 text-green-400 border border-green-500/20",
  rejected: "bg-red-500/10 text-red-400 border border-red-500/20",
  completed: "bg-[#E8714A]/10 text-[#E8714A] border border-[#E8714A]/20",
  cancelled: "bg-white/5 text-gray-500 border border-white/10",
  no_show: "bg-purple-500/10 text-purple-400 border border-purple-500/20",
};

export default function DashboardPage() {
  const { user, role, loading } = useAuthStore();
  const router = useRouter();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [fetching, setFetching] = useState(true);
  const [salonId, setSalonId] = useState<string | null>(null);
  const [salonName, setSalonName] = useState("");

  useEffect(() => {
    if (!loading && !user) router.push("/login");
    if (!loading && role !== "salon") router.push("/browse");
  }, [user, role, loading, router]);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      try {
        const { db } = await import("@/lib/firebase/config");
        const { collection, query, where, getDocs } = await import("firebase/firestore");
        const q = query(collection(db, "salons"), where("ownerId", "==", user.uid));
        const snapshot = await getDocs(q);
        if (!snapshot.empty) {
          const salon = snapshot.docs[0];
          setSalonId(salon.id);
          setSalonName(salon.data().name);
          const data = await getBookingsBySalon(salon.id);
          setBookings(data as Booking[]);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setFetching(false);
      }
    };
    if (user) fetchData();
  }, [user]);

  const handleStatus = async (bookingId: string, status: string) => {
    if (!user) return;
    try {
      const token = await user.getIdToken();
      await updateBookingStatusViaApi(token, bookingId, status);
      setBookings((prev) =>
        prev.map((b) =>
          b.id === bookingId ? { ...b, status: status as Booking["status"] } : b
        )
      );
      toast.success(`Booking marked as ${status}!`);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Failed to update booking";
      console.error(error);
      toast.error(msg);
    }
  };

  const pending = bookings.filter((b) => b.status === "pending");
  const completed = bookings.filter((b) => b.status === "completed");
  const accepted = bookings.filter((b) => b.status === "accepted");

  const stats = [
    { label: "Total", value: bookings.length, color: "text-white" },
    { label: "Pending", value: pending.length, color: "text-yellow-400" },
    { label: "Accepted", value: accepted.length, color: "text-green-400" },
    { label: "Completed", value: completed.length, color: "text-[#E8714A]" },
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
        <div className="relative max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-0.5 bg-[#E8714A]" />
              <span className="text-sm tracking-widest text-gray-400 uppercase">
                Salon Dashboard
              </span>
            </div>
            <h2 className="text-4xl font-serif font-bold text-white mb-2">
              {salonName || "Your"}{" "}
              <span className="text-[#E8714A]">Dashboard</span>
            </h2>
            <p className="text-gray-500">Manage your bookings and stylists</p>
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
          <Link href="/stylists">
            <button className="bg-[#E8714A] hover:bg-[#d4613a] text-white px-6 py-2 rounded-full text-sm font-medium transition-all">
              Manage Stylists
            </button>
          </Link>
          <Link href="/salon/register">
            <button className="border border-white/20 hover:border-[#E8714A] text-gray-300 hover:text-white px-6 py-2 rounded-full text-sm font-medium transition-all">
              Register Salon
            </button>
          </Link>
        </div>

        {!salonId && !fetching && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16 bg-white/5 rounded-2xl border border-white/10 mb-8"
          >
            <div className="text-6xl mb-4">🏪</div>
            <p className="text-gray-400 text-lg mb-2">
              You haven&apos;t registered your salon yet
            </p>
            <p className="text-gray-600 text-sm mb-6">
              Register your salon to start accepting bookings
            </p>
            <Link href="/salon/register">
              <button className="bg-[#E8714A] hover:bg-[#d4613a] text-white px-8 py-3 rounded-full font-medium transition-all">
                Register Your Salon
              </button>
            </Link>
          </motion.div>
        )}

        {pending.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-6 h-0.5 bg-[#E8714A]" />
              <h3 className="text-xl font-serif font-bold text-white flex items-center gap-2">
                Pending Requests
                <span className="bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 text-sm px-2 py-0.5 rounded-full">
                  {pending.length}
                </span>
              </h3>
            </div>
            <div className="space-y-4">
              {pending.map((booking, i) => (
                <motion.div
                  key={booking.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="bg-white/5 rounded-2xl p-6 border border-yellow-500/20"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-serif font-bold text-white">
                        Booking #{booking.id.slice(0, 8).toUpperCase()}
                      </p>
                      <p className="text-gray-400 text-sm mt-1">
                        <strong>Client:</strong> {booking.customerNameSnapshot || booking.customerName || "Customer"}
                        {booking.stylistNameSnapshot || booking.stylistName ? ` • Stylist: ${booking.stylistNameSnapshot || booking.stylistName}` : ""}
                      </p>
                      <p className="text-[#E8714A] text-sm font-medium mt-1">
                        ✂️ {booking.serviceNameSnapshot || "Service"}
                        {booking.servicePrice ? ` • ₹${booking.servicePrice}` : ""}
                        {booking.serviceDurationMinutes ? ` • ${booking.serviceDurationMinutes} mins` : ""}
                      </p>
                      <p className="text-gray-500 text-sm mt-1">
                        📅 {booking.date} • 🕐 {booking.startTime ? `${booking.startTime} – ${booking.endTime}` : booking.timeSlot}
                      </p>
                      {booking.serviceNote && (
                        <p className="text-gray-400 text-xs mt-1 bg-white/5 p-2 rounded-lg inline-block">
                          💬 {booking.serviceNote}
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleStatus(booking.id, "accepted")}
                        className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-xl text-sm font-medium transition-all"
                      >
                        Accept
                      </button>
                      <button
                        onClick={() => handleStatus(booking.id, "rejected")}
                        className="border border-red-500/30 hover:border-red-500 text-red-400 px-4 py-2 rounded-xl text-sm font-medium transition-all"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {bookings.filter((b) => b.status !== "pending").length > 0 && (
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-6 h-0.5 bg-[#E8714A]" />
              <h3 className="text-xl font-serif font-bold text-white">
                All Bookings
              </h3>
            </div>
            <div className="space-y-4">
              {bookings
                .filter((b) => b.status !== "pending")
                .map((booking, i) => (
                  <motion.div
                    key={booking.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="bg-white/5 rounded-2xl p-6 border border-white/10"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-serif font-bold text-white">
                          Booking #{booking.id.slice(0, 8).toUpperCase()}
                        </p>
                        <p className="text-gray-400 text-sm mt-1">
                          <strong>Client:</strong> {booking.customerNameSnapshot || booking.customerName || "Customer"}
                          {booking.stylistNameSnapshot || booking.stylistName ? ` • Stylist: ${booking.stylistNameSnapshot || booking.stylistName}` : ""}
                        </p>
                        <p className="text-[#E8714A] text-sm font-medium mt-1">
                          ✂️ {booking.serviceNameSnapshot || "Service"}
                          {booking.servicePrice ? ` • ₹${booking.servicePrice}` : ""}
                          {booking.serviceDurationMinutes ? ` • ${booking.serviceDurationMinutes} mins` : ""}
                        </p>
                        <p className="text-gray-500 text-sm mt-1">
                          📅 {booking.date} • 🕐 {booking.startTime ? `${booking.startTime} – ${booking.endTime}` : booking.timeSlot}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${
                            statusColors[booking.status]
                          }`}
                        >
                          {booking.status.charAt(0).toUpperCase() +
                            booking.status.slice(1).replace("_", " ")}
                        </span>
                        {booking.status === "accepted" && (
                          <>
                            <button
                              onClick={() =>
                                handleStatus(booking.id, "completed")
                              }
                              className="bg-[#E8714A] hover:bg-[#d4613a] text-white px-3 py-1.5 rounded-xl text-xs font-medium transition-all"
                            >
                              Complete
                            </button>
                            <button
                              onClick={() =>
                                handleStatus(booking.id, "no_show")
                              }
                              className="border border-purple-500/40 hover:border-purple-500 text-purple-300 px-3 py-1.5 rounded-xl text-xs font-medium transition-all"
                            >
                              No-Show
                            </button>
                            <button
                              onClick={() =>
                                handleStatus(booking.id, "cancelled")
                              }
                              className="border border-red-500/30 hover:border-red-500 text-red-400 px-3 py-1.5 rounded-xl text-xs font-medium transition-all"
                            >
                              Cancel
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}