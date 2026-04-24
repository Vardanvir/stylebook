"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { getSalons } from "@/lib/firebase/firestore";
import { Salon } from "@/types";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { motion } from "framer-motion";

const SALON_IMAGES = [
  "https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=600&q=80",
  "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=600&q=80",
  "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=600&q=80",
  "https://images.unsplash.com/photo-1633681926022-84c23e8cb2d6?w=600&q=80",
  "https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?w=600&q=80",
  "https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?w=600&q=80",
];

export default function BrowsePage() {
  const { user, loading } = useAuthStore();
  const router = useRouter();
  const [salons, setSalons] = useState<Salon[]>([]);
  const [search, setSearch] = useState("");
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading, router]);

  useEffect(() => {
    const fetchSalons = async () => {
      try {
        const data = await getSalons();
        setSalons(data as Salon[]);
      } catch (error) {
        console.error(error);
      } finally {
        setFetching(false);
      }
    };
    fetchSalons();
  }, []);

  const filtered = salons.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.city.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <div className="relative py-20 px-6 overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1600&q=80"
            alt="hero"
            className="w-full h-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0a]/50 via-transparent to-[#0a0a0a]" />
        </div>
        <div className="relative max-w-6xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="w-8 h-0.5 bg-[#E8714A]" />
              <span className="text-sm tracking-widest text-gray-400 uppercase">
                Find Your Salon
              </span>
              <div className="w-8 h-0.5 bg-[#E8714A]" />
            </div>
            <h2 className="text-5xl font-serif font-bold text-white mb-4">
              Browse <span className="text-[#E8714A]">Salons</span>
            </h2>
            <p className="text-gray-400 mb-8">
              Discover top salons and book your favorite stylist
            </p>
            <div className="max-w-md mx-auto">
              <Input
                placeholder="Search by salon name or city..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bg-white/10 border-white/20 text-white placeholder:text-gray-500 focus:border-[#E8714A] rounded-xl h-12"
              />
            </div>
          </motion.div>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-6 py-12">
        {fetching ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="bg-white/5 rounded-2xl overflow-hidden border border-white/10 animate-pulse"
              >
                <div className="h-48 bg-white/10" />
                <div className="p-5 space-y-3">
                  <div className="h-4 bg-white/10 rounded w-3/4" />
                  <div className="h-3 bg-white/10 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-24"
          >
            <div className="text-6xl mb-4">✂️</div>
            <p className="text-gray-400 text-xl font-medium">No salons found</p>
            <p className="text-gray-600 text-sm mt-2">
              Check back soon — more salons are joining!
            </p>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((salon, i) => (
              <motion.div
                key={salon.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Link href={`/salon/${salon.id}`}>
                  <div className="bg-white/5 rounded-2xl overflow-hidden border border-white/10 hover:border-[#E8714A]/50 transition-all hover:-translate-y-1 cursor-pointer group">
                    <div className="h-48 overflow-hidden relative">
                      <img
                        src={salon.coverImage || SALON_IMAGES[i % SALON_IMAGES.length]}
                        alt={salon.name}
                        className="w-full h-full object-cover grayscale group-hover:grayscale-0 group-hover:scale-105 transition-all duration-500"
                      />
                      <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-sm rounded-full px-3 py-1 text-sm font-medium flex items-center gap-1">
                        <span className="text-[#E8714A]">★</span>
                        <span className="text-white">
                          {salon.rating > 0 ? salon.rating.toFixed(1) : "New"}
                        </span>
                      </div>
                    </div>
                    <div className="p-5">
                      <h3 className="font-serif font-bold text-lg text-white">
                        {salon.name}
                      </h3>
                      <p className="text-gray-500 text-sm mt-1">
                        📍 {salon.city}
                      </p>
                      <p className="text-gray-600 text-sm mt-2 line-clamp-2">
                        {salon.description}
                      </p>
                      <button className="w-full mt-4 bg-[#E8714A] hover:bg-[#d4613a] text-white py-2 rounded-xl font-medium transition-all text-sm">
                        View Stylists
                      </button>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}