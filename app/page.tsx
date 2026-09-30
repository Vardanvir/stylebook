"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthStore } from "@/store/authStore";
import { motion } from "framer-motion";
import { db } from "@/lib/firebase/config";
import { collection, getDocs, query, where, orderBy, limit } from "firebase/firestore";
import dynamic from "next/dynamic";

const SalonsMap = dynamic(() => import("@/components/shared/SalonsMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-96 bg-white/5 rounded-2xl animate-pulse flex items-center justify-center">
      <p className="text-gray-500">Loading map...</p>
    </div>
  ),
});

interface Salon {
  id: string;
  name: string;
  city: string;
  address: string;
  description: string;
  coverImage: string;
  rating: number;
  featured?: boolean;
}

interface Review {
  id: string;
  comment: string;
  rating: number;
  customerId: string;
  customerName?: string;
}

export default function HomePage() {
  const { user, role, loading } = useAuthStore();
  const router = useRouter();
  const [salons, setSalons] = useState<Salon[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState({ salons: 0, users: 0, bookings: 0 });

  useEffect(() => {
    if (!loading && user) {
      if (role === "admin") router.push("/admin");
      else if (role === "salon") router.push("/dashboard");
      else router.push("/browse");
    }
  }, [user, role, loading, router]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const salonsSnap = await getDocs(
          query(collection(db, "salons"), where("status", "==", "approved"))
        );
        setSalons(salonsSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Salon)));
        setStats((prev) => ({ ...prev, salons: salonsSnap.size }));
      } catch (error) {
        console.error(error);
      }

      try {
        const reviewsSnap = await getDocs(
          query(collection(db, "reviews"), orderBy("createdAt", "desc"), limit(6))
        );
        setReviews(reviewsSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Review)));
      } catch (error) {
        console.error(error);
      }
    };
    fetchData();
  }, []);

  const fallbackReviews = [
    { id: "1", comment: "Amazing experience! Found my perfect stylist and the booking was so easy.", rating: 5, customerId: "1", customerName: "Rahul S." },
    { id: "2", comment: "StyleBook changed how I find salons. Love that I can pick my specific stylist!", rating: 5, customerId: "2", customerName: "Priya M." },
    { id: "3", comment: "The platform is beautiful and super easy to use. Highly recommend!", rating: 4, customerId: "3", customerName: "Arjun K." },
  ];

  const displayReviews = reviews.length > 0 ? reviews : fallbackReviews;

  const fadeUp = {
    initial: { opacity: 0, y: 30 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6 },
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white overflow-x-hidden">

      {/* HERO */}
      <section className="relative h-screen flex items-end pb-20 px-10">
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1600&q=80"
            alt="hero"
            className="w-full h-full object-cover opacity-60"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
        </div>
        <div className="relative z-10 max-w-6xl mx-auto w-full">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-0.5 bg-[#E8714A]" />
              <span className="text-sm tracking-widest text-gray-300 uppercase">
                Welcome to StyleBook
              </span>
            </div>
            <h1 className="text-6xl md:text-8xl font-serif font-bold leading-tight mb-6">
              Book Your <br />
              <span className="text-[#E8714A]">Perfect Stylist</span>
            </h1>
            <p className="text-gray-300 max-w-xl mb-8 text-lg leading-relaxed">
              StyleBook is India&apos;s premier stylist booking platform. Discover
              talented stylists, view their portfolios, and book the person —
              not just the service.
            </p>
            <div className="flex gap-4 flex-wrap">
              <Link href="/register">
                <button className="bg-[#E8714A] hover:bg-[#d4613a] text-white px-8 py-3 rounded-full font-medium transition-all">
                  Book Now
                </button>
              </Link>
              <Link href="/register?role=salon">
                <button className="border border-white/40 hover:border-white text-white px-8 py-3 rounded-full font-medium transition-all">
                  List Your Salon
                </button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* MARQUEE */}
      <div className="bg-[#E8714A] py-4 overflow-hidden">
        <div className="flex animate-marquee whitespace-nowrap">
          {Array(8).fill("STYLEBOOK · BOOK YOUR STYLIST · PREMIUM EXPERIENCE · ").map((text, i) => (
            <span key={i} className="text-xl font-bold tracking-widest text-white/90 mx-4">
              {text}
            </span>
          ))}
        </div>
      </div>

      {/* STATS */}
      {stats.salons > 0 && (
        <section className="py-16 px-10 bg-[#0a0a0a]">
          <div className="max-w-6xl mx-auto flex justify-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="text-center"
            >
              <div className="text-5xl font-serif font-bold text-[#E8714A]">
                {stats.salons}+
              </div>
              <div className="text-gray-400 mt-2">Partner Salons</div>
            </motion.div>
          </div>
        </section>
      )}

      {/* HOW IT WORKS */}
      <section id="services" className="py-24 px-10 bg-[#111111]">
        <div className="max-w-6xl mx-auto">
          <motion.div {...fadeUp} className="text-center mb-16">
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="w-8 h-0.5 bg-[#E8714A]" />
              <span className="text-sm tracking-widest text-gray-400 uppercase">
                Simple Process
              </span>
              <div className="w-8 h-0.5 bg-[#E8714A]" />
            </div>
            <h2 className="text-4xl font-serif font-bold text-white mb-4">
              How <span className="text-[#E8714A]">StyleBook</span> Works
            </h2>
            <p className="text-gray-500 max-w-xl mx-auto">
              Book your perfect stylist in 3 simple steps
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { step: "01", title: "Browse Salons", desc: "Explore top-rated salons in your city. Filter by location, rating, and specialization.", icon: "🔍" },
              { step: "02", title: "Choose Your Stylist", desc: "View detailed stylist profiles — portfolios, specializations, experience and real reviews.", icon: "✂️" },
              { step: "03", title: "Book Instantly", desc: "Pick your date and time slot. See real-time availability and confirm in seconds.", icon: "📅" },
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.15 + 0.2 }}
                className="relative p-8 bg-white/5 rounded-2xl border border-white/10 hover:border-[#E8714A]/30 transition-all"
              >
                <div className="text-5xl mb-6">{item.icon}</div>
                <div className="absolute top-6 right-6 text-6xl font-serif font-bold text-white/5">
                  {item.step}
                </div>
                <h3 className="text-xl font-serif font-bold text-white mb-3">{item.title}</h3>
                <p className="text-gray-500 leading-relaxed">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* WHY STYLEBOOK */}
      <section id="about" className="py-24 px-10 bg-[#0a0a0a]">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
          <motion.div {...fadeUp}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-0.5 bg-[#E8714A]" />
              <span className="text-sm tracking-widest text-gray-400 uppercase">Why Us</span>
            </div>
            <h2 className="text-4xl font-serif font-bold text-white mb-2">What Makes</h2>
            <h2 className="text-4xl font-serif font-bold text-[#E8714A] mb-6">StyleBook Different</h2>
            <div className="space-y-4">
              {[
                { title: "Book the Person, Not the Service", desc: "Every stylist has a full profile with portfolio, specializations and reviews." },
                { title: "Real-time Availability", desc: "See exactly which time slots are available and book instantly without double booking." },
                { title: "Verified Salons Only", desc: "Every salon is manually reviewed and approved by our team before going live." },
                { title: "AI-Ready Platform", desc: "Smart recommendations based on your booking history and style preferences." },
              ].map((item, i) => (
                <div key={i} className="flex items-start gap-4">
                  <div className="w-2 h-2 rounded-full bg-[#E8714A] mt-2 flex-shrink-0" />
                  <div>
                    <p className="text-white font-medium">{item.title}</p>
                    <p className="text-gray-500 text-sm mt-1">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
            <Link href="/register">
              <button className="mt-8 bg-[#E8714A] hover:bg-[#d4613a] text-white px-8 py-3 rounded-full font-medium transition-all">
                Get Started Free
              </button>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="grid grid-cols-2 gap-4"
          >
            {[
              "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=400&q=80",
              "https://images.unsplash.com/photo-1633681926022-84c23e8cb2d6?w=400&q=80",
              "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=400&q=80",
              "https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?w=400&q=80",
            ].map((img, i) => (
              <div key={i} className={`rounded-2xl overflow-hidden ${i === 1 ? "mt-8" : ""}`}>
                <img src={img} alt="stylist" className="w-full h-40 object-cover grayscale hover:grayscale-0 transition-all duration-500" />
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* SALONS ON MAP */}
      <section className="py-24 px-10 bg-[#111111]">
        <div className="max-w-6xl mx-auto">
          <motion.div {...fadeUp} className="text-center mb-12">
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="w-8 h-0.5 bg-[#E8714A]" />
              <span className="text-sm tracking-widest text-gray-400 uppercase">Locations</span>
              <div className="w-8 h-0.5 bg-[#E8714A]" />
            </div>
            <h2 className="text-4xl font-serif font-bold text-white mb-4">
              Salons Near <span className="text-[#E8714A]">You</span>
            </h2>
            <p className="text-gray-500">Find StyleBook partner salons across the country</p>
          </motion.div>
          <SalonsMap salons={salons} />
        </div>
      </section>

      {/* FEATURED SALONS */}
      <section className="py-24 px-10 bg-[#0a0a0a]">
        <div className="max-w-6xl mx-auto">
          {salons.length === 0 && (
            <div className="mb-4 text-center">
              <span className="inline-block px-3 py-1 bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 rounded-full text-xs font-medium">
                ✦ Showing example salons — real salons will appear once partners join
              </span>
            </div>
          )}
          <motion.div {...fadeUp} className="flex items-end justify-between mb-12">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-0.5 bg-[#E8714A]" />
                <span className="text-sm tracking-widest text-gray-400 uppercase">Top Picks</span>
              </div>
              <h2 className="text-4xl font-serif font-bold text-white">
                Featured <span className="text-[#E8714A]">Salons</span>
              </h2>
            </div>
            <Link href="/register">
              <button className="border border-[#E8714A]/30 hover:border-[#E8714A] text-[#E8714A] px-6 py-2 rounded-full text-sm transition-all">
                View All →
              </button>
            </Link>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(salons.length > 0 ? salons.slice(0, 3) : [
              { id: "demo-1", name: "The Style Studio", city: "Mumbai", description: "Premium grooming for the modern gentleman.", coverImage: "https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=600&q=80", rating: 0, featured: false, address: "Mumbai", },
              { id: "demo-2", name: "Luxe Cuts", city: "Delhi", description: "Where luxury meets precision cutting.", coverImage: "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=600&q=80", rating: 0, featured: false, address: "Delhi" },
              { id: "demo-3", name: "Crown Barbershop", city: "Bangalore", description: "Top-rated barbershop with expert stylists.", coverImage: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=600&q=80", rating: 0, featured: false, address: "Bangalore" },
            ]).map((salon, i) => (
              <motion.div
                key={salon.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 + 0.2 }}
                className="bg-white/5 rounded-2xl overflow-hidden border border-white/10 hover:border-[#E8714A]/30 transition-all group"
              >
                <div className="h-48 overflow-hidden relative">
                  <img
                    src={salon.coverImage || "https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=600&q=80"}
                    alt={salon.name}
                    className="w-full h-full object-cover grayscale group-hover:grayscale-0 group-hover:scale-105 transition-all duration-500"
                  />
                  <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-sm rounded-full px-3 py-1 text-sm flex items-center gap-1">
                    <span className="text-[#E8714A]">★</span>
                    <span className="text-white">{salon.rating > 0 ? salon.rating.toFixed(1) : "New"}</span>
                  </div>
                  {salon.featured && (
                    <div className="absolute top-3 left-3 bg-[#E8714A] rounded-full px-3 py-1 text-xs font-bold text-white">
                      FEATURED
                    </div>
                  )}
                </div>
                <div className="p-5">
                  <h3 className="font-serif font-bold text-lg text-white">{salon.name}</h3>
                  <p className="text-gray-500 text-sm mt-1">📍 {salon.city}</p>
                  <p className="text-gray-600 text-sm mt-2 line-clamp-2">{salon.description}</p>
                  <Link href="/register">
                    <button className="w-full mt-4 bg-[#E8714A] hover:bg-[#d4613a] text-white py-2 rounded-xl font-medium transition-all text-sm">
                      View Stylists
                    </button>
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>

          <motion.div {...fadeUp} className="mt-12 p-6 bg-white/5 rounded-2xl border border-[#E8714A]/20 text-center">
            <p className="text-[#E8714A] font-serif text-xl font-bold mb-2">🌟 Get Your Salon Featured</p>
            <p className="text-gray-400 text-sm mb-4">
              Reach thousands of customers by getting your salon featured at the top of StyleBook. Featured salons get 5x more bookings.
            </p>
            <Link href="/register?role=salon">
              <button className="bg-[#E8714A] hover:bg-[#d4613a] text-white px-8 py-3 rounded-full font-medium transition-all text-sm">
                List Your Salon →
              </button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* REVIEWS */}
      <section className="py-24 px-10 bg-[#111111]">
        <div className="max-w-6xl mx-auto">
          {reviews.length === 0 && (
            <div className="mb-4 text-center">
              <span className="inline-block px-3 py-1 bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 rounded-full text-xs font-medium">
                ✦ Showing example reviews — real reviews will appear as customers leave feedback
              </span>
            </div>
          )}
          <motion.div {...fadeUp} className="text-center mb-12">
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="w-8 h-0.5 bg-[#E8714A]" />
              <span className="text-sm tracking-widest text-gray-400 uppercase">Testimonials</span>
              <div className="w-8 h-0.5 bg-[#E8714A]" />
            </div>
            <h2 className="text-4xl font-serif font-bold text-white mb-4">
              Voices of <span className="text-[#E8714A]">Satisfaction</span>
            </h2>
            <p className="text-gray-500">What our customers say about StyleBook</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {displayReviews.slice(0, 3).map((review, i) => (
              <motion.div
                key={review.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 + 0.2 }}
                className="bg-white/5 rounded-2xl p-6 border border-white/10"
              >
                <div className="text-4xl text-[#E8714A] mb-4">&quot;</div>
                <p className="text-gray-300 leading-relaxed mb-6">{review.comment}</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#E8714A] flex items-center justify-center text-white font-bold">
                    {review.customerName?.charAt(0) || "U"}
                  </div>
                  <div>
                    <p className="font-bold text-white">{review.customerName || "Happy Customer"}</p>
                    <div className="flex items-center gap-0.5 mt-0.5">
                      {Array(review.rating).fill("★").map((star, j) => (
                        <span key={j} className="text-[#E8714A] text-sm">{star}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ORANGE MARQUEE */}
      <div className="bg-[#E8714A] py-4 overflow-hidden">
        <div className="flex animate-marquee-reverse whitespace-nowrap">
          {Array(8).fill("JOIN STYLEBOOK · LIST YOUR SALON · GROW YOUR BUSINESS · ").map((text, i) => (
            <span key={i} className="text-xl font-bold tracking-widest text-white/90 mx-4">
              {text}
            </span>
          ))}
        </div>
      </div>

      {/* CTA FOR SALONS */}
      <section id="contact" className="py-24 px-10 bg-[#0a0a0a]">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
          <motion.div {...fadeUp}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-0.5 bg-[#E8714A]" />
              <span className="text-sm tracking-widest text-gray-400 uppercase">For Salon Owners</span>
            </div>
            <h2 className="text-4xl font-serif font-bold text-white mb-6">
              Grow Your <span className="text-[#E8714A]">Business</span>
            </h2>
            <div className="space-y-4 mb-8">
              {[
                "Get discovered by thousands of customers",
                "Manage bookings from one dashboard",
                "Showcase your stylists and portfolio",
                "Accept or reject bookings easily",
                "Get featured for maximum visibility",
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#E8714A]/20 border border-[#E8714A]/40 flex items-center justify-center flex-shrink-0">
                    <span className="text-[#E8714A] text-xs">✓</span>
                  </div>
                  <span className="text-gray-300">{item}</span>
                </div>
              ))}
            </div>
            <Link href="/register?role=salon">
              <button className="bg-[#E8714A] hover:bg-[#d4613a] text-white px-8 py-3 rounded-full font-medium transition-all">
                List Your Salon Free
              </button>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="bg-white/5 rounded-2xl p-8 border border-white/10"
          >
            <h3 className="text-2xl font-serif font-bold text-white mb-6">Contact Us</h3>
            <div className="space-y-4 text-gray-400">
              <p className="flex items-center gap-3"><span className="text-[#E8714A]">✉️</span>hello@stylebook.app</p>
              <p className="flex items-center gap-3"><span className="text-[#E8714A]">📞</span>+91 98765 43210</p>
              <p className="flex items-center gap-3"><span className="text-[#E8714A]">📍</span>India</p>
            </div>
            <div className="mt-8 p-4 bg-[#E8714A]/10 border border-[#E8714A]/20 rounded-xl">
              <p className="text-[#E8714A] font-medium text-sm">🚀 Currently onboarding salons for free!</p>
              <p className="text-gray-500 text-xs mt-1">Join now and get featured placement at no cost during our launch period.</p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#050505] pt-16 pb-8 px-10">
        <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 mb-12 text-gray-400 text-sm">
          <div>
            <h3 className="text-white font-serif font-bold text-xl mb-4">
              Style<span className="text-[#E8714A]">Book</span>
            </h3>
            <p className="leading-relaxed text-sm">
              India&apos;s premier stylist booking platform. Book the person, not just the service.
            </p>
          </div>
          <div>
            <h3 className="text-white font-bold mb-4">Platform</h3>
            <div className="space-y-2">
              <Link href="/register" className="block hover:text-[#E8714A] transition-colors">Book a Stylist</Link>
              <Link href="/register?role=salon" className="block hover:text-[#E8714A] transition-colors">List Your Salon</Link>
              <Link href="/browse" className="block hover:text-[#E8714A] transition-colors">Browse Salons</Link>
              <Link href="/login" className="block hover:text-[#E8714A] transition-colors">Sign In</Link>
            </div>
          </div>
          <div>
            <h3 className="text-white font-bold mb-4">Company</h3>
            <div className="space-y-2">
              <a href="#about" className="block hover:text-[#E8714A] transition-colors">About Us</a>
              <a href="#contact" className="block hover:text-[#E8714A] transition-colors">Contact</a>
              <a href="#services" className="block hover:text-[#E8714A] transition-colors">How It Works</a>
            </div>
          </div>
          <div>
            <h3 className="text-white font-bold mb-4">Legal</h3>
            <div className="space-y-2">
              <p className="hover:text-[#E8714A] cursor-pointer transition-colors">Privacy Policy</p>
              <p className="hover:text-[#E8714A] cursor-pointer transition-colors">Terms of Service</p>
              <p className="hover:text-[#E8714A] cursor-pointer transition-colors">Cookie Policy</p>
            </div>
          </div>
        </div>
        <div className="border-t border-white/5 pt-8">
          <p className="text-[120px] font-bold text-[#E8714A]/10 text-center leading-none select-none">
            StyleBook
          </p>
          <p className="text-center text-gray-600 text-sm mt-4">
            © 2025 StyleBook. All Rights Reserved. Made with ❤️ in India
          </p>
        </div>
      </footer>
    </div>
  );
}