"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { createSalon } from "@/lib/firebase/firestore";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { motion } from "framer-motion";

export default function RegisterSalonPage() {
  const { user, role, loading } = useAuthStore();
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    if (!loading && !user) router.push("/login");
    if (!loading && role !== "salon") router.push("/browse");
  }, [user, role, loading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !description || !address || !city || !phone) {
      toast.error("Please fill all fields");
      return;
    }
    if (!user) return;
    setSaving(true);
    try {
      await createSalon({
        ownerId: user.uid,
        name,
        description,
        address,
        city,
        phone,
        photos: [],
        coverImage: "",
        workingHours: {
          mon: { open: "09:00", close: "18:00", isOpen: true },
          tue: { open: "09:00", close: "18:00", isOpen: true },
          wed: { open: "09:00", close: "18:00", isOpen: true },
          thu: { open: "09:00", close: "18:00", isOpen: true },
          fri: { open: "09:00", close: "18:00", isOpen: true },
          sat: { open: "09:00", close: "18:00", isOpen: true },
          sun: { open: "09:00", close: "18:00", isOpen: false },
        },
      });
      toast.success("Salon registered! Waiting for admin approval.");
      router.push("/dashboard");
    } catch (error) {
      console.error(error);
      toast.error("Failed to register salon");
    } finally {
      setSaving(false);
    }
  };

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
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-0.5 bg-[#E8714A]" />
              <span className="text-sm tracking-widest text-gray-400 uppercase">
                For Salon Owners
              </span>
            </div>
            <h2 className="text-4xl font-serif font-bold text-white mb-2">
              Register Your <span className="text-[#E8714A]">Salon</span>
            </h2>
            <p className="text-gray-500">
              Fill in your salon details. Our team will review and approve it.
            </p>
          </motion.div>
        </div>
      </div>

      <main className="max-w-2xl mx-auto px-6 py-10">
        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          onSubmit={handleSubmit}
          className="bg-white/5 rounded-2xl p-6 border border-white/10 space-y-5"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="w-6 h-0.5 bg-[#E8714A]" />
            <h3 className="text-lg font-serif font-bold text-white">
              Salon Details
            </h3>
          </div>

          <div>
            <Label className="text-gray-300 mb-2 block">Salon Name</Label>
            <Input
              placeholder="e.g. The Style Studio"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-white/10 border-white/20 text-white placeholder:text-gray-600 focus:border-[#E8714A] rounded-xl h-12"
            />
          </div>
          <div>
            <Label className="text-gray-300 mb-2 block">Description</Label>
            <Input
              placeholder="What makes your salon special..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="bg-white/10 border-white/20 text-white placeholder:text-gray-600 focus:border-[#E8714A] rounded-xl h-12"
            />
          </div>
          <div>
            <Label className="text-gray-300 mb-2 block">Address</Label>
            <Input
              placeholder="Full street address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="bg-white/10 border-white/20 text-white placeholder:text-gray-600 focus:border-[#E8714A] rounded-xl h-12"
            />
          </div>
          <div>
            <Label className="text-gray-300 mb-2 block">City</Label>
            <Input
              placeholder="e.g. Mumbai"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="bg-white/10 border-white/20 text-white placeholder:text-gray-600 focus:border-[#E8714A] rounded-xl h-12"
            />
          </div>
          <div>
            <Label className="text-gray-300 mb-2 block">Phone Number</Label>
            <Input
              placeholder="e.g. +91 98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="bg-white/10 border-white/20 text-white placeholder:text-gray-600 focus:border-[#E8714A] rounded-xl h-12"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-[#E8714A] hover:bg-[#d4613a] disabled:opacity-50 text-white py-3 rounded-xl font-medium transition-all"
          >
            {saving ? "Registering..." : "Register Salon"}
          </button>
        </motion.form>
      </main>
    </div>
  );
}