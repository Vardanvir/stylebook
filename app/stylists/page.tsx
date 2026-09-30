"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import {
  getStylistsBySalon,
  createStylist,
  deactivateStylist,
} from "@/lib/firebase/firestore";
import { Stylist } from "@/types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import Link from "next/link";
import { motion } from "framer-motion";

const STYLIST_IMAGES = [
  "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=400&q=80",
  "https://images.unsplash.com/photo-1633681926022-84c23e8cb2d6?w=400&q=80",
  "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=400&q=80",
  "https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?w=400&q=80",
];

export default function ManageStylists() {
  const { user, role, loading } = useAuthStore();
  const router = useRouter();
  const [stylists, setStylists] = useState<Stylist[]>([]);
  const [salonId, setSalonId] = useState<string | null>(null);
  const [fetching, setFetching] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [experience, setExperience] = useState("");
  const [specializations, setSpecializations] = useState("");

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
          const data = await getStylistsBySalon(salon.id);
          setStylists(data as Stylist[]);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setFetching(false);
      }
    };
    if (user) fetchData();
  }, [user]);

  const handleAddStylist = async () => {
    if (!name || !bio || !experience || !specializations) {
      toast.error("Please fill all fields");
      return;
    }
    if (!salonId) {
      toast.error("Please register your salon first");
      return;
    }
    setSaving(true);
    try {
      await createStylist({
        salonId,
        name,
        bio,
        experienceYears: parseInt(experience),
        specializations: specializations.split(",").map((s) => s.trim()),
        profileImage: "",
        portfolio: [],
        workingDays: ["mon", "tue", "wed", "thu", "fri"],
        workingHours: { start: "09:00", end: "18:00" },
        slotDurationMins: 60,
        tags: [],
        skillScore: {},
      });
      toast.success("Stylist added!");
      setShowForm(false);
      setName("");
      setBio("");
      setExperience("");
      setSpecializations("");
      const data = await getStylistsBySalon(salonId);
      setStylists(data as Stylist[]);
    } catch (error) {
      console.error(error);
      toast.error("Failed to add stylist");
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (id: string) => {
    try {
      await deactivateStylist(id);
      setStylists((prev) => prev.filter((s) => s.id !== id));
      toast.success("Stylist deactivated");
    } catch (error) {
      console.error(error);
      toast.error("Failed to deactivate stylist");
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <div className="relative py-16 px-6 overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1622286342621-4bd786c2447c?w=1600&q=80"
            alt="hero"
            className="w-full h-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0a]/50 to-[#0a0a0a]" />
        </div>
        <div className="relative max-w-4xl mx-auto flex items-center justify-between">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-0.5 bg-[#E8714A]" />
              <span className="text-sm tracking-widest text-gray-400 uppercase">
                Salon Management
              </span>
            </div>
            <h2 className="text-4xl font-serif font-bold text-white">
              Manage <span className="text-[#E8714A]">Stylists</span>
            </h2>
          </motion.div>
          <div className="flex gap-3">
            <button
              onClick={() => setShowForm(!showForm)}
              className="bg-[#E8714A] hover:bg-[#d4613a] text-white px-6 py-2 rounded-full text-sm font-medium transition-all"
            >
              {showForm ? "Cancel" : "+ Add Stylist"}
            </button>
            <Link href="/dashboard">
              <button className="border border-white/20 hover:border-[#E8714A] text-gray-300 hover:text-white px-6 py-2 rounded-full text-sm font-medium transition-all">
                Dashboard
              </button>
            </Link>
          </div>
        </div>
      </div>

      <main className="max-w-4xl mx-auto px-6 py-10">
        {showForm && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 rounded-2xl p-6 border border-[#E8714A]/30 mb-8 space-y-4"
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-6 h-0.5 bg-[#E8714A]" />
              <h3 className="text-lg font-serif font-bold text-white">
                New Stylist
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-gray-300 mb-2 block">Name</Label>
                <Input
                  placeholder="Stylist name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="bg-white/10 border-white/20 text-white placeholder:text-gray-600 focus:border-[#E8714A] rounded-xl h-12"
                />
              </div>
              <div>
                <Label className="text-gray-300 mb-2 block">
                  Years of Experience
                </Label>
                <Input
                  type="number"
                  placeholder="e.g. 5"
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  className="bg-white/10 border-white/20 text-white placeholder:text-gray-600 focus:border-[#E8714A] rounded-xl h-12"
                />
              </div>
            </div>
            <div>
              <Label className="text-gray-300 mb-2 block">Bio</Label>
              <Input
                placeholder="Short bio..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="bg-white/10 border-white/20 text-white placeholder:text-gray-600 focus:border-[#E8714A] rounded-xl h-12"
              />
            </div>
            <div>
              <Label className="text-gray-300 mb-2 block">
                Specializations{" "}
                <span className="text-gray-600 font-normal">
                  (comma separated)
                </span>
              </Label>
              <Input
                placeholder="e.g. fade, curls, coloring"
                value={specializations}
                onChange={(e) => setSpecializations(e.target.value)}
                className="bg-white/10 border-white/20 text-white placeholder:text-gray-600 focus:border-[#E8714A] rounded-xl h-12"
              />
            </div>
            <button
              onClick={handleAddStylist}
              disabled={saving}
              className="w-full bg-[#E8714A] hover:bg-[#d4613a] disabled:opacity-50 text-white py-3 rounded-xl font-medium transition-all"
            >
              {saving ? "Saving..." : "Save Stylist"}
            </button>
          </motion.div>
        )}

        {fetching ? (
          <div className="text-center py-20">
            <div className="animate-spin w-8 h-8 border-4 border-[#E8714A] border-t-transparent rounded-full mx-auto" />
          </div>
        ) : stylists.length === 0 ? (
          <div className="text-center py-24">
            <div className="text-6xl mb-4">✂️</div>
            <p className="text-gray-400 text-lg">No stylists yet</p>
            <p className="text-gray-600 text-sm mt-2">
              Add your first stylist to get started
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {stylists.map((stylist, i) => (
              <motion.div
                key={stylist.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="bg-white/5 rounded-2xl overflow-hidden border border-white/10 hover:border-[#E8714A]/30 transition-all group"
              >
                <div className="h-40 overflow-hidden relative">
                  <img
                    src={stylist.profileImage || STYLIST_IMAGES[i % STYLIST_IMAGES.length]}
                    alt={stylist.name}
                    className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                  <div className="absolute bottom-3 left-4">
                    <p className="font-serif font-bold text-white">
                      {stylist.name}
                    </p>
                    <p className="text-gray-300 text-xs">
                      {stylist.experienceYears} years exp.
                    </p>
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex flex-wrap gap-2 mb-3">
                    {stylist.specializations.slice(0, 3).map((spec) => (
                      <span
                        key={spec}
                        className="px-2 py-1 bg-[#E8714A]/10 text-[#E8714A] border border-[#E8714A]/20 rounded-full text-xs"
                      >
                        {spec}
                      </span>
                    ))}
                  </div>
                  <button
                    onClick={() => handleDeactivate(stylist.id)}
                    className="w-full border border-red-500/20 hover:border-red-500 text-red-400 hover:text-red-300 py-2 rounded-xl text-sm font-medium transition-all"
                  >
                    Deactivate Stylist
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}