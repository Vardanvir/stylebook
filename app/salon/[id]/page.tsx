"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { getSalonById, getStylistsBySalon } from "@/lib/firebase/firestore";
import { Salon, Stylist } from "@/types";
import { useAuthStore } from "@/store/authStore";
import { motion } from "framer-motion";

const STYLIST_IMAGES = [
  "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=400&q=80",
  "https://images.unsplash.com/photo-1633681926022-84c23e8cb2d6?w=400&q=80",
  "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=400&q=80",
  "https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?w=400&q=80",
  "https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?w=400&q=80",
];

export default function SalonPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user, loading } = useAuthStore();
  const [salon, setSalon] = useState<Salon | null>(null);
  const [stylists, setStylists] = useState<Stylist[]>([]);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading, router]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const salonData = await getSalonById(id as string);
        setSalon(salonData as Salon);
        const stylistData = await getStylistsBySalon(id as string);
        setStylists(stylistData as Stylist[]);
      } catch (error) {
        console.error(error);
      } finally {
        setFetching(false);
      }
    };
    if (id) fetchData();
  }, [id]);

  if (fetching) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-[#E8714A] border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!salon) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-400 text-xl">Salon not found</p>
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

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <div className="relative h-80 overflow-hidden">
        <img
          src={salon.coverImage || "https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=1200&q=80"}
          alt={salon.name}
          className="w-full h-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-black/40 to-transparent" />
        <div className="absolute bottom-8 left-0 right-0 max-w-6xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-0.5 bg-[#E8714A]" />
              <span className="text-sm tracking-widest text-gray-400 uppercase">
                Salon
              </span>
            </div>
            <h2 className="text-4xl font-serif font-bold text-white mb-2">
              {salon.name}
            </h2>
            <div className="flex items-center gap-4 text-sm">
              <span className="text-gray-300">📍 {salon.address}, {salon.city}</span>
              <span className="flex items-center gap-1 bg-black/40 backdrop-blur-sm px-3 py-1 rounded-full">
                <span className="text-[#E8714A]">★</span>
                <span className="text-white">
                  {salon.rating > 0 ? salon.rating.toFixed(1) : "New"}
                </span>
              </span>
              <span className="text-gray-300">📞 {salon.phone}</span>
            </div>
          </motion.div>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-6 py-10">
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 mb-10">
          <p className="text-gray-300 text-lg leading-relaxed">
            {salon.description}
          </p>
        </div>

        <div className="flex items-center gap-4 mb-8">
          <div className="w-8 h-0.5 bg-[#E8714A]" />
          <h3 className="text-2xl font-serif font-bold text-white">
            Meet Our <span className="text-[#E8714A]">Stylists</span>
          </h3>
        </div>

        {stylists.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">✂️</div>
            <p className="text-gray-500 text-lg">No stylists available yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {stylists.map((stylist, i) => (
              <motion.div
                key={stylist.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="bg-white/5 rounded-2xl overflow-hidden border border-white/10 hover:border-[#E8714A]/50 transition-all hover:-translate-y-1 group"
              >
                <div className="h-56 overflow-hidden relative">
                  <img
                    src={stylist.profileImage || STYLIST_IMAGES[i % STYLIST_IMAGES.length]}
                    alt={stylist.name}
                    className="w-full h-full object-cover grayscale group-hover:grayscale-0 group-hover:scale-105 transition-all duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4">
                    <h4 className="font-serif font-bold text-xl text-white">
                      {stylist.name}
                    </h4>
                    <p className="text-gray-300 text-sm">
                      {stylist.experienceYears} years experience
                    </p>
                  </div>
                  <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-sm rounded-full px-3 py-1 text-sm flex items-center gap-1">
                    <span className="text-[#E8714A]">★</span>
                    <span className="text-white">
                      {stylist.rating > 0 ? stylist.rating.toFixed(1) : "New"}
                    </span>
                  </div>
                </div>
                <div className="p-5">
                  <p className="text-gray-500 text-sm mb-3 line-clamp-2">
                    {stylist.bio}
                  </p>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {stylist.specializations.slice(0, 3).map((spec) => (
                      <span
                        key={spec}
                        className="px-2 py-1 bg-[#E8714A]/10 text-[#E8714A] border border-[#E8714A]/20 rounded-full text-xs font-medium"
                      >
                        {spec}
                      </span>
                    ))}
                  </div>
                  <Link href={`/book/${stylist.id}`}>
                    <button className="w-full bg-[#E8714A] hover:bg-[#d4613a] text-white py-2 rounded-xl font-medium transition-all text-sm">
                      Book Now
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