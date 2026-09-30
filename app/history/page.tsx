"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getBookingsByCustomer, updateBookingStatusViaApi } from "@/lib/firebase/firestore";
import { Booking } from "@/types";
import { useAuthStore } from "@/store/authStore";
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

const statusIcons: Record<string, string> = {
  pending: "⏳",
  accepted: "✅",
  rejected: "❌",
  completed: "🎉",
  cancelled: "🚫",
  no_show: "👤",
};

export default function HistoryPage() {
  const { user, loading } = useAuthStore();
  const router = useRouter();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading, router]);

  useEffect(() => {
    const fetchBookings = async () => {
      if (!user) return;
      try {
        const data = await getBookingsByCustomer(user.uid);
        setBookings(data as Booking[]);
      } catch (error) {
        console.error(error);
      } finally {
        setFetching(false);
      }
    };
    if (user) fetchBookings();
  }, [user]);

  const handleCancelBooking = async (bookingId: string) => {
    if (!user) return;
    if (!confirm("Are you sure you want to cancel this appointment?")) return;

    try {
      const token = await user.getIdToken();
      await updateBookingStatusViaApi(token, bookingId, "cancelled");
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status: "cancelled" } : b))
      );
      toast.success("Appointment cancelled successfully");
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Failed to cancel appointment";
      toast.error(msg);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <div className="relative py-16 px-6 overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=1600&q=80"
            alt="hero"
            className="w-full h-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0a]/50 to-[#0a0a0a]" />
        </div>
        <div className="relative max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-0.5 bg-[#E8714A]" />
              <span className="text-sm tracking-widest text-gray-400 uppercase">
                Your Appointments
              </span>
            </div>
            <h2 className="text-4xl font-serif font-bold text-white mb-2">
              My <span className="text-[#E8714A]">Bookings</span>
            </h2>
            <p className="text-gray-500">
              Track all your appointments in one place
            </p>
          </motion.div>
        </div>
      </div>

      <main className="max-w-3xl mx-auto px-6 py-10">
        {fetching ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white/5 rounded-2xl p-6 border border-white/10 animate-pulse"
              >
                <div className="h-4 bg-white/10 rounded w-1/3 mb-3" />
                <div className="h-3 bg-white/10 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-24"
          >
            <div className="text-6xl mb-4">📅</div>
            <p className="text-gray-400 text-xl font-medium">No bookings yet</p>
            <p className="text-gray-600 text-sm mt-2 mb-6">
              Book your first stylist to get started
            </p>
            <Link href="/browse">
              <button className="bg-[#E8714A] hover:bg-[#d4613a] text-white px-8 py-3 rounded-full font-medium transition-all">
                Find a Stylist
              </button>
            </Link>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking, i) => (
              <motion.div
                key={booking.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="bg-white/5 rounded-2xl p-6 border border-white/10 hover:border-[#E8714A]/30 transition-all"
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-serif font-bold text-white text-lg">
                      Booking #{booking.id.slice(0, 8).toUpperCase()}
                    </p>
                    <p className="text-gray-400 text-sm mt-1">
                      {booking.salonNameSnapshot ? `📍 ${booking.salonNameSnapshot} • ` : ""}
                      Stylist: <strong>{booking.stylistNameSnapshot || booking.stylistName || "Stylist"}</strong>
                    </p>
                    {booking.serviceNameSnapshot && (
                      <p className="text-[#E8714A] text-sm font-medium mt-1">
                        ✂️ {booking.serviceNameSnapshot}
                        {booking.servicePrice ? ` • ₹${booking.servicePrice}` : ""}
                        {booking.serviceDurationMinutes ? ` • ${booking.serviceDurationMinutes} mins` : ""}
                      </p>
                    )}
                    <p className="text-gray-500 text-sm mt-1">
                      📅 {booking.date} &nbsp;•&nbsp; 🕐 {booking.startTime ? `${booking.startTime} – ${booking.endTime}` : booking.timeSlot}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${
                      statusColors[booking.status]
                    }`}
                  >
                    {statusIcons[booking.status]}{" "}
                    {booking.status.charAt(0).toUpperCase() +
                      booking.status.slice(1).replace("_", " ")}
                  </span>
                </div>

                {booking.serviceNote && (
                  <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-gray-400 mb-4">
                    💬 {booking.serviceNote}
                  </div>
                )}

                <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                  {(booking.status === "pending" || booking.status === "accepted") ? (
                    <button
                      onClick={() => handleCancelBooking(booking.id)}
                      className="text-red-400 hover:text-red-300 text-sm font-medium transition-all"
                    >
                      Cancel Appointment
                    </button>
                  ) : (
                    <span className="text-xs text-gray-600">
                      Completed or inactive
                    </span>
                  )}
                  <Link href={`/book/${booking.stylistId}`}>
                    <button className="text-[#E8714A] text-sm font-medium hover:underline transition-all">
                      Book again →
                    </button>
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}