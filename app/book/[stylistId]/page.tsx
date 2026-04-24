"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { getStylistById, createBooking, getUserById, getBookedSlots } from "@/lib/firebase/firestore";
import { Stylist } from "@/types";
import { useAuthStore } from "@/store/authStore";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { motion } from "framer-motion";

const TIME_SLOTS = [
  "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
  "12:00", "12:30", "13:00", "13:30", "14:00", "14:30",
  "15:00", "15:30", "16:00", "16:30", "17:00", "17:30",
];

const STYLIST_IMAGES = [
  "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=400&q=80",
  "https://images.unsplash.com/photo-1633681926022-84c23e8cb2d6?w=400&q=80",
  "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=400&q=80",
];

interface CustomerInfo {
  displayName: string;
  email: string;
  phone: string;
}

export default function BookPage() {
  const { stylistId } = useParams();
  const router = useRouter();
  const { user, loading } = useAuthStore();
  const [stylist, setStylist] = useState<Stylist | null>(null);
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo>({
    displayName: "",
    email: "",
    phone: "",
  });
  const [date, setDate] = useState("");
  const [selectedSlot, setSelectedSlot] = useState("");
  const [note, setNote] = useState("");
  const [booking, setBooking] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading, router]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await getStylistById(stylistId as string);
        setStylist(data as Stylist);
        if (user) {
          const userData = await getUserById(user.uid) as CustomerInfo | null;
          if (userData) {
            setCustomerInfo({
              displayName: userData.displayName || "",
              email: userData.email || user.email || "",
              phone: userData.phone || "",
            });
          }
        }
      } catch (error) {
        console.error(error);
      } finally {
        setFetching(false);
      }
    };
    if (stylistId && user) fetchData();
  }, [stylistId, user]);

  const handleBooking = async () => {
    if (!date || !selectedSlot) {
      toast.error("Please select a date and time slot");
      return;
    }
    if (!customerInfo.displayName || !customerInfo.phone) {
      toast.error("Please fill in your contact information");
      return;
    }
    if (!user || !stylist) return;
    setBooking(true);
    try {
      await createBooking({
        customerId: user.uid,
        customerName: customerInfo.displayName,
        customerEmail: customerInfo.email,
        customerPhone: customerInfo.phone,
        salonId: stylist.salonId,
        stylistId: stylist.id,
        stylistName: stylist.name,
        date,
        timeSlot: selectedSlot,
        serviceNote: note,
      });
      toast.success("Booking confirmed! 🎉");
      router.push("/history");
    } catch (error) {
      console.error(error);
      toast.error("Booking failed. Please try again.");
    } finally {
      setBooking(false);
    }
  };

  if (fetching) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-[#E8714A] border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!stylist) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-400 text-xl">Stylist not found</p>
          <button
            onClick={() => router.push("/browse")}
            className="mt-4 bg-[#E8714A] text-white px-6 py-2 rounded-xl"
          >
            Back to browse
          </button>
        </div>
      </div>
    );
  }
  useEffect(() => {
  const fetchSlots = async () => {
    if (!date || !stylist) return;
    setLoadingSlots(true);
    try {
      const slots = await getBookedSlots(stylist.id, date);
      setBookedSlots(slots);
    } catch (error) {
      console.error(error);
    } finally {
      setLoadingSlots(false);
    }
  };
  fetchSlots();
}, [date, stylist]);
  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <div className="max-w-2xl mx-auto px-6 py-10">

        {/* Stylist Info Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl overflow-hidden border border-white/10 mb-6 group"
        >
          <div className="h-48 overflow-hidden relative">
            <img
              src={stylist.profileImage || STYLIST_IMAGES[0]}
              alt={stylist.name}
              className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
            <div className="absolute bottom-4 left-6 right-6 flex items-end justify-between">
              <div>
                <h2 className="text-2xl font-serif font-bold text-white">
                  {stylist.name}
                </h2>
                <p className="text-gray-300 text-sm">
                  {stylist.experienceYears} years experience
                </p>
              </div>
              <div className="flex items-center gap-1 bg-black/60 backdrop-blur-sm px-3 py-1 rounded-full">
                <span className="text-[#E8714A]">★</span>
                <span className="text-white text-sm font-medium">
                  {stylist.rating > 0 ? stylist.rating.toFixed(1) : "New"}
                </span>
              </div>
            </div>
          </div>
          <div className="p-5 bg-white/5">
            <div className="flex flex-wrap gap-2 mb-3">
              {stylist.specializations.slice(0, 4).map((spec) => (
                <span
                  key={spec}
                  className="px-3 py-1 bg-[#E8714A]/10 text-[#E8714A] border border-[#E8714A]/20 rounded-full text-xs font-medium"
                >
                  {spec}
                </span>
              ))}
            </div>
            <p className="text-gray-400 text-sm">{stylist.bio}</p>
          </div>
        </motion.div>

        {/* Customer Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white/5 rounded-2xl p-6 border border-white/10 space-y-4 mb-6"
        >
          <div className="flex items-center gap-3">
            <div className="w-6 h-0.5 bg-[#E8714A]" />
            <h3 className="text-lg font-serif font-bold text-white">
              Your Information
            </h3>
          </div>
          <p className="text-gray-500 text-sm">
            This information will be shared with your stylist
          </p>
          <div>
            <Label className="text-gray-300 mb-2 block">Full Name</Label>
            <Input
              placeholder="Your name"
              value={customerInfo.displayName}
              onChange={(e) =>
                setCustomerInfo({ ...customerInfo, displayName: e.target.value })
              }
              className="bg-white/10 border-white/20 text-white placeholder:text-gray-600 focus:border-[#E8714A] rounded-xl h-12"
            />
          </div>
          <div>
            <Label className="text-gray-300 mb-2 block">Phone Number</Label>
            <Input
              placeholder="+91 98765 43210"
              value={customerInfo.phone}
              onChange={(e) =>
                setCustomerInfo({ ...customerInfo, phone: e.target.value })
              }
              className="bg-white/10 border-white/20 text-white placeholder:text-gray-600 focus:border-[#E8714A] rounded-xl h-12"
            />
          </div>
          <div>
            <Label className="text-gray-300 mb-2 block">Email</Label>
            <Input
              value={customerInfo.email}
              disabled
              className="bg-white/5 border-white/10 text-gray-500 rounded-xl h-12 cursor-not-allowed"
            />
          </div>
        </motion.div>

        {/* Booking Slot */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white/5 rounded-2xl p-6 border border-white/10 space-y-6"
        >
          <div className="flex items-center gap-3">
            <div className="w-6 h-0.5 bg-[#E8714A]" />
            <h3 className="text-lg font-serif font-bold text-white">
              Choose Your Slot
            </h3>
          </div>

          <div>
            <Label className="text-gray-300 mb-2 block">Select Date</Label>
            <Input
              type="date"
              min={today}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="bg-white/10 border-white/20 text-white focus:border-[#E8714A] rounded-xl h-12"
            />
          </div>

          {date && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
            >
              <Label className="text-gray-300 mb-2 block">
                Select Time Slot
              </Label>
              {loadingSlots ? (
  <div className="text-center py-4 text-gray-500 text-sm">
    Checking availability...
  </div>
) : (
  <div className="grid grid-cols-3 gap-2">
    {TIME_SLOTS.map((slot) => {
      const isBooked = bookedSlots.includes(slot);
      const isSelected = selectedSlot === slot;
      return (
        <button
          key={slot}
          onClick={() => !isBooked && setSelectedSlot(slot)}
          disabled={isBooked}
          className={`py-2 px-3 rounded-xl border text-sm font-medium transition-all relative ${
            isBooked
              ? "border-red-500/20 bg-red-500/5 text-red-400/50 cursor-not-allowed line-through"
              : isSelected
              ? "border-[#E8714A] bg-[#E8714A] text-white"
              : "border-white/20 text-gray-400 hover:border-[#E8714A]/50 hover:text-white"
          }`}
        >
          {slot}
          {isBooked && (
            <span className="block text-xs text-red-400/50 leading-none mt-0.5">
              Booked
            </span>
          )}
        </button>
      );
    })}
  </div>
)}
            </motion.div>
          )}

          <div>
            <Label className="text-gray-300 mb-2 block">
              Service Note{" "}
              <span className="text-gray-600 font-normal">(optional)</span>
            </Label>
            <Input
              placeholder="e.g. I want a fade with a line up..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="bg-white/10 border-white/20 text-white placeholder:text-gray-600 focus:border-[#E8714A] rounded-xl h-12"
            />
          </div>

          {date && selectedSlot && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="bg-[#E8714A]/10 border border-[#E8714A]/20 rounded-xl p-4 text-sm text-[#E8714A]"
            >
              Booking <strong>{stylist.name}</strong> on{" "}
              <strong>{date}</strong> at <strong>{selectedSlot}</strong>
            </motion.div>
          )}

          <button
            onClick={handleBooking}
            disabled={booking || !date || !selectedSlot}
            className="w-full bg-[#E8714A] hover:bg-[#d4613a] disabled:opacity-50 text-white py-3 rounded-xl font-medium transition-all text-base"
          >
            {booking ? "Confirming..." : "Confirm Booking"}
          </button>
        </motion.div>
      </div>
    </div>
  );
}

<div className="flex items-center gap-4 text-xs text-gray-500 mt-2">
  <div className="flex items-center gap-1">
    <div className="w-3 h-3 rounded border border-[#E8714A] bg-[#E8714A]" />
    <span>Selected</span>
  </div>
  <div className="flex items-center gap-1">
    <div className="w-3 h-3 rounded border border-white/20" />
    <span>Available</span>
  </div>
  <div className="flex items-center gap-1">
    <div className="w-3 h-3 rounded border border-red-500/20 bg-red-500/5" />
    <span>Booked</span>
  </div>
</div>