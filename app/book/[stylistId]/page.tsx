"use client";

import { useEffect, useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  getStylistById,
  getSalonById,
  getServicesBySalon,
  getUserById,
  createBookingViaApi,
} from "@/lib/firebase/firestore";
import { Stylist, Salon, Service } from "@/types";
import { useAuthStore } from "@/store/authStore";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { getNowIST, getDayKeyIST, AvailableSlot } from "@/lib/availability";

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
  const [salon, setSalon] = useState<Salon | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [selectedService, setSelectedService] = useState<Service | null>(null);

  const [customerInfo, setCustomerInfo] = useState<CustomerInfo>({
    displayName: "",
    email: "",
    phone: "",
  });

  const [date, setDate] = useState("");
  const [availableSlots, setAvailableSlots] = useState<AvailableSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotReason, setSlotReason] = useState<string | null>(null);

  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [fetching, setFetching] = useState(true);

  // Authentication gate
  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading, router]);

  // Initial data loading (Stylist, Salon, Services, Customer Profile)
  useEffect(() => {
    const fetchData = async () => {
      try {
        if (!stylistId) return;
        const stylistData = await getStylistById(stylistId as string);
        if (!stylistData) {
          setFetching(false);
          return;
        }
        setStylist(stylistData);

        // Fetch salon
        if (stylistData.salonId) {
          const salonData = await getSalonById(stylistData.salonId);
          setSalon(salonData);

          // Fetch active services for this salon
          const serviceList = await getServicesBySalon(stylistData.salonId);
          setServices(serviceList);
          if (serviceList.length > 0) {
            setSelectedService(serviceList[0]);
          }
        }

        // Prefill customer profile
        if (user) {
          const userData = (await getUserById(user.uid)) as CustomerInfo | null;
          setCustomerInfo({
            displayName: userData?.displayName || user.displayName || "",
            email: userData?.email || user.email || "",
            phone: userData?.phone || "",
          });
        }
      } catch (error) {
        console.error("Error loading booking prerequisites:", error);
        toast.error("Failed to load booking details");
      } finally {
        setFetching(false);
      }
    };

    if (stylistId && user) fetchData();
  }, [stylistId, user]);

  // Calculate IST Date Bounds (Today to +30 days)
  const { todayIST, maxDateIST } = useMemo(() => {
    const now = getNowIST();
    const today = now.dateStr;

    const [year, month, day] = today.split("-").map(Number);
    const maxD = new Date(Date.UTC(year, month - 1, day + 30, 12, 0, 0));
    const maxDate = maxD.toISOString().split("T")[0];

    return { todayIST: today, maxDateIST: maxDate };
  }, []);

  // Fetch real available slots when service and date are selected
  useEffect(() => {
    const fetchSlots = async () => {
      if (!stylist || !selectedService || !date) {
        setAvailableSlots([]);
        setSelectedSlot(null);
        setSlotReason(null);
        return;
      }

      setLoadingSlots(true);
      setSelectedSlot(null);
      setSlotReason(null);

      try {
        const res = await fetch(
          `/api/availability?stylistId=${stylist.id}&serviceId=${selectedService.id}&date=${date}`
        );
        const json = await res.json();

        if (!res.ok) {
          setAvailableSlots([]);
          setSlotReason(json.error || "Unable to check availability");
          return;
        }

        const slots = json.data?.slots || [];
        setAvailableSlots(slots);

        if (slots.length === 0) {
          const reason =
            json.data?.reasonsIfEmpty?.[0] ||
            "No available slots for the selected date and service duration.";
          setSlotReason(reason);
        }
      } catch (error) {
        console.error("Failed to fetch slots:", error);
        setAvailableSlots([]);
        setSlotReason("Failed to load availability. Please try again.");
      } finally {
        setLoadingSlots(false);
      }
    };

    fetchSlots();
  }, [stylist, selectedService, date]);

  // Confirm booking submission
  const handleBookingSubmit = async () => {
    if (!user) {
      toast.error("Please login to complete your booking");
      return;
    }
    if (!stylist || !salon || !selectedService) {
      toast.error("Missing booking selections");
      return;
    }
    if (!date || !selectedSlot) {
      toast.error("Please select an available time slot");
      return;
    }
    if (!customerInfo.displayName.trim() || !customerInfo.phone.trim()) {
      toast.error("Please provide your full name and contact phone number");
      return;
    }

    setSubmitting(true);
    try {
      const token = await user.getIdToken();
      await createBookingViaApi(token, {
        salonId: salon.id,
        stylistId: stylist.id,
        serviceId: selectedService.id,
        date,
        startTime: selectedSlot.startTime,
        customerName: customerInfo.displayName.trim(),
        customerPhone: customerInfo.phone.trim(),
        customerEmail: customerInfo.email.trim(),
        serviceNote: note.trim(),
      });

      toast.success("Appointment confirmed! 🎉");
      router.push("/history");
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Booking submission failed";
      console.error("Booking error:", msg);
      toast.error(msg);

      // If slot was taken by a concurrent customer, trigger availability re-fetch
      if (msg.includes("reserved by another customer") || msg.includes("SLOT_ALREADY_BOOKED")) {
        setSelectedSlot(null);
        // Refresh availability list
        if (stylist && selectedService && date) {
          const res = await fetch(
            `/api/availability?stylistId=${stylist.id}&serviceId=${selectedService.id}&date=${date}`
          );
          const json = await res.json();
          setAvailableSlots(json.data?.slots || []);
        }
      }
    } finally {
      setSubmitting(false);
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

  const selectedDayKey = date ? getDayKeyIST(date) : null;
  const isStylistOffDay =
    selectedDayKey && !stylist.workingDays?.map((d) => d.toLowerCase()).includes(selectedDayKey);

  return (
    <div className="min-h-screen bg-[#0a0a0a] pb-20">
      <div className="max-w-3xl mx-auto px-6 py-10 space-y-8">
        {/* Step 1: Stylist Info Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl overflow-hidden border border-white/10 group"
        >
          <div className="h-44 overflow-hidden relative">
            <img
              src={stylist.profileImage || STYLIST_IMAGES[0]}
              alt={stylist.name}
              className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
            <div className="absolute bottom-4 left-6 right-6 flex items-end justify-between">
              <div>
                <p className="text-xs text-[#E8714A] uppercase tracking-widest font-semibold mb-1">
                  Selected Stylist
                </p>
                <h2 className="text-2xl font-serif font-bold text-white">
                  {stylist.name}
                </h2>
                <p className="text-gray-300 text-sm">
                  {salon?.name ? `📍 ${salon.name} • ` : ""}
                  {stylist.experienceYears} years experience
                </p>
              </div>
              <div className="flex items-center gap-1 bg-black/60 backdrop-blur-sm px-3 py-1 rounded-full text-xs text-white">
                <span className="text-[#E8714A]">★</span>
                <span>{stylist.rating > 0 ? stylist.rating.toFixed(1) : "New"}</span>
              </div>
            </div>
          </div>

          <div className="p-4 bg-white/5 flex flex-wrap gap-2 items-center justify-between">
            <div className="flex flex-wrap gap-2">
              {stylist.specializations?.slice(0, 4).map((spec) => (
                <span
                  key={spec}
                  className="px-2.5 py-0.5 bg-[#E8714A]/10 text-[#E8714A] border border-[#E8714A]/20 rounded-full text-xs font-medium"
                >
                  {spec}
                </span>
              ))}
            </div>
            <span className="text-xs text-gray-500">
              Hours: {stylist.workingHours?.start || "09:00"} – {stylist.workingHours?.end || "18:00"}
            </span>
          </div>
        </motion.div>

        {/* Step 2: Service Selection */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white/5 rounded-2xl p-6 border border-white/10 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-6 h-0.5 bg-[#E8714A]" />
              <h3 className="text-lg font-serif font-bold text-white">
                1. Select a Service
              </h3>
            </div>
            <span className="text-xs text-gray-400">
              {services.length} available {services.length === 1 ? "service" : "services"}
            </span>
          </div>

          {services.length === 0 ? (
            <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-xl text-yellow-300 text-sm">
              No active services have been listed for this salon yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {services.map((srv) => {
                const isSelected = selectedService?.id === srv.id;
                return (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => {
                      setSelectedService(srv);
                      setSelectedSlot(null);
                    }}
                    className={`p-4 rounded-xl border text-left transition-all relative ${
                      isSelected
                        ? "border-[#E8714A] bg-[#E8714A]/10 shadow-lg shadow-[#E8714A]/5"
                        : "border-white/10 bg-white/5 hover:border-white/20"
                    }`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <p className="font-semibold text-white text-base leading-tight">
                        {srv.name}
                      </p>
                      <span className="text-[#E8714A] font-bold text-base">
                        ₹{srv.price}
                      </span>
                    </div>
                    {srv.category && (
                      <span className="text-xs text-gray-400 block mb-2">
                        {srv.category}
                      </span>
                    )}
                    {srv.description && (
                      <p className="text-xs text-gray-500 line-clamp-2 mb-3">
                        {srv.description}
                      </p>
                    )}
                    <div className="flex items-center justify-between text-xs text-gray-400 pt-2 border-t border-white/5">
                      <span>⏱️ {srv.durationMinutes} mins</span>
                      {isSelected && (
                        <span className="text-[#E8714A] font-semibold">
                          ✓ Selected
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </motion.div>

        {/* Step 3: Date Picker */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="bg-white/5 rounded-2xl p-6 border border-white/10 space-y-4"
        >
          <div className="flex items-center gap-3">
            <div className="w-6 h-0.5 bg-[#E8714A]" />
            <h3 className="text-lg font-serif font-bold text-white">
              2. Choose Appointment Date
            </h3>
          </div>

          <div>
            <Label className="text-gray-300 mb-2 block">
              Appointment Date (IST)
            </Label>
            <Input
              type="date"
              min={todayIST}
              max={maxDateIST}
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setSelectedSlot(null);
              }}
              className="bg-white/10 border-white/20 text-white focus:border-[#E8714A] rounded-xl h-12 text-base"
            />
          </div>

          {isStylistOffDay && (
            <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-amber-300">
              ⚠️ Note: {stylist.name} is usually off-duty on {selectedDayKey?.toUpperCase()}s.
            </div>
          )}
        </motion.div>

        {/* Step 4: Available Time Slots */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white/5 rounded-2xl p-6 border border-white/10 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-6 h-0.5 bg-[#E8714A]" />
              <h3 className="text-lg font-serif font-bold text-white">
                3. Choose Available Time Slot
              </h3>
            </div>
            {selectedService && (
              <span className="text-xs text-gray-400">
                Duration: {selectedService.durationMinutes} mins
              </span>
            )}
          </div>

          {!date ? (
            <p className="text-gray-500 text-sm py-4">
              Please select an appointment date above to view available time slots.
            </p>
          ) : loadingSlots ? (
            <div className="py-8 flex flex-col items-center justify-center space-y-2">
              <div className="animate-spin w-6 h-6 border-2 border-[#E8714A] border-t-transparent rounded-full" />
              <p className="text-xs text-gray-400">
                Calculating real-time availability...
              </p>
            </div>
          ) : availableSlots.length === 0 ? (
            <div className="p-4 bg-white/5 border border-white/10 rounded-xl text-sm text-gray-400">
              {slotReason || "No slots available on this date. Please choose another date."}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                {availableSlots.map((slot) => {
                  const isSelected = selectedSlot?.startTime === slot.startTime;
                  return (
                    <button
                      key={slot.startTime}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`py-3 px-3 rounded-xl border text-sm font-medium transition-all text-center ${
                        isSelected
                          ? "border-[#E8714A] bg-[#E8714A] text-white shadow-lg shadow-[#E8714A]/20 scale-[1.02]"
                          : "border-white/15 bg-white/5 text-gray-300 hover:border-[#E8714A]/60 hover:text-white"
                      }`}
                    >
                      <span className="block font-semibold text-base">
                        {slot.startTime}
                      </span>
                      <span className="block text-[10px] text-gray-400 mt-0.5">
                        until {slot.endTime}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-4 text-xs text-gray-500 pt-1">
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded-full border border-[#E8714A] bg-[#E8714A]" />
                  <span>Selected</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded-full border border-white/20 bg-white/5" />
                  <span>Available</span>
                </div>
              </div>
            </div>
          )}
        </motion.div>

        {/* Step 5: Contact Info & Note */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="bg-white/5 rounded-2xl p-6 border border-white/10 space-y-4"
        >
          <div className="flex items-center gap-3">
            <div className="w-6 h-0.5 bg-[#E8714A]" />
            <h3 className="text-lg font-serif font-bold text-white">
              4. Contact Information
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label className="text-gray-300 mb-1.5 block text-xs">
                Full Name *
              </Label>
              <Input
                placeholder="Enter your name"
                value={customerInfo.displayName}
                onChange={(e) =>
                  setCustomerInfo({ ...customerInfo, displayName: e.target.value })
                }
                className="bg-white/10 border-white/20 text-white rounded-xl h-11"
              />
            </div>
            <div>
              <Label className="text-gray-300 mb-1.5 block text-xs">
                Phone Number *
              </Label>
              <Input
                placeholder="+91 98765 43210"
                value={customerInfo.phone}
                onChange={(e) =>
                  setCustomerInfo({ ...customerInfo, phone: e.target.value })
                }
                className="bg-white/10 border-white/20 text-white rounded-xl h-11"
              />
            </div>
          </div>

          <div>
            <Label className="text-gray-300 mb-1.5 block text-xs">
              Service Notes <span className="text-gray-500">(optional)</span>
            </Label>
            <Input
              placeholder="e.g. Skin fade with textured top, or hair coloring notes"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="bg-white/10 border-white/20 text-white rounded-xl h-11 text-sm"
            />
          </div>
        </motion.div>

        {/* Step 6: Booking Summary & Final Confirmation */}
        {selectedService && date && selectedSlot && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-gradient-to-br from-[#E8714A]/15 to-transparent border border-[#E8714A]/30 rounded-2xl p-6 space-y-4"
          >
            <h4 className="text-base font-serif font-bold text-white flex items-center justify-between">
              <span>Appointment Summary</span>
              <span className="text-[#E8714A] text-lg font-bold">
                ₹{selectedService.price}
              </span>
            </h4>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs pt-1">
              <div>
                <span className="text-gray-400 block">Salon</span>
                <strong className="text-white text-sm">{salon?.name || "Salon"}</strong>
              </div>
              <div>
                <span className="text-gray-400 block">Stylist</span>
                <strong className="text-white text-sm">{stylist.name}</strong>
              </div>
              <div>
                <span className="text-gray-400 block">Service</span>
                <strong className="text-white text-sm">{selectedService.name}</strong>
              </div>
              <div>
                <span className="text-gray-400 block">Date</span>
                <strong className="text-white text-sm">{date}</strong>
              </div>
              <div>
                <span className="text-gray-400 block">Time Slot</span>
                <strong className="text-[#E8714A] text-sm">
                  {selectedSlot.startTime} – {selectedSlot.endTime}
                </strong>
              </div>
              <div>
                <span className="text-gray-400 block">Duration</span>
                <strong className="text-white text-sm">
                  {selectedService.durationMinutes} mins
                </strong>
              </div>
            </div>

            <button
              type="button"
              onClick={handleBookingSubmit}
              disabled={submitting}
              className="w-full bg-[#E8714A] hover:bg-[#d4613a] disabled:opacity-50 text-white py-3.5 rounded-xl font-medium transition-all text-base shadow-lg shadow-[#E8714A]/25 cursor-pointer mt-4"
            >
              {submitting ? "Securing Appointment..." : "Confirm & Book Appointment"}
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
}