"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { createSalon } from "@/lib/firebase/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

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
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <nav className="flex items-center justify-between px-6 py-4 border-b bg-white dark:bg-gray-800">
        <h1 className="text-2xl font-bold text-blue-600">StyleBook</h1>
      </nav>

      <main className="max-w-2xl mx-auto px-6 py-10">
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          Register your salon
        </h2>
        <p className="text-gray-500 mb-8">
          Fill in your salon details. Our team will review and approve it.
        </p>

        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-gray-800 rounded-2xl p-6 border shadow-sm space-y-5"
        >
          <div>
            <Label>Salon Name</Label>
            <Input
              placeholder="e.g. The Style Studio"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <Label>Description</Label>
            <Input
              placeholder="What makes your salon special..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <Label>Address</Label>
            <Input
              placeholder="Full street address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <Label>City</Label>
            <Input
              placeholder="e.g. Mumbai"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <Label>Phone Number</Label>
            <Input
              placeholder="e.g. +91 98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1"
            />
          </div>

          <Button type="submit" className="w-full" disabled={saving}>
            {saving ? "Registering..." : "Register Salon"}
          </Button>
        </form>
      </main>
    </div>
  );
}