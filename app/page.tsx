"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthStore } from "@/store/authStore";
import { motion } from "framer-motion";

export default function HomePage() {
  const { user, role, loading } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      if (role === "admin") router.push("/admin");
      else if (role === "salon") router.push("/dashboard");
      else router.push("/browse");
    }
  }, [user, role, loading, router]);

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white overflow-x-hidden">

      {/* HERO */}
      <section id="home" className="relative h-screen flex items-end pb-20 px-10">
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
              Experience <br />
              <span className="text-[#E8714A]">The Luxury</span>
            </h1>
            <p className="text-gray-300 max-w-md mb-8 text-lg">
              StyleBook is a full service barbershop. We offer hair cuts for men
              and boys. We also offer shaving, coloring, waxing as well.
            </p>
            <div className="flex gap-4">
              <Link href="/register">
                <button className="bg-[#E8714A] hover:bg-[#d4613a] text-white px-8 py-3 rounded-full font-medium transition-all">
                  Book Now
                </button>
              </Link>
              <a href="#services">
                <button className="border border-white/40 hover:border-white text-white px-8 py-3 rounded-full font-medium transition-all">
                  View Services
                </button>
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* MARQUEE */}
      <div className="bg-[#E8714A] py-4 overflow-hidden">
        <div className="flex animate-marquee whitespace-nowrap">
          {Array(6).fill("STYLEBOOK SALOON FOR MEN ✦ ").map((text, i) => (
            <span key={i} className="text-2xl font-bold tracking-widest text-white/90 mx-4">
              {text}
            </span>
          ))}
        </div>
      </div>

      {/* ABOUT / FIND US */}
      <section id="about" className="py-24 px-10 bg-[#f5f0eb]">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl font-serif font-bold text-gray-900 mb-4">
              Find us on <span className="text-[#E8714A]">Map</span>
            </h2>
            <p className="text-gray-600 leading-relaxed mb-8">
              StyleBook is a sleek hair grooming salon for men. We like to make
              your experience a super-premium with warm smiles, personalized
              cuts grooming. We promise to deliver a very satisfying overall
              experience.
            </p>
            <div className="flex gap-4">
              <Link href="/register">
                <button className="bg-[#E8714A] hover:bg-[#d4613a] text-white px-6 py-3 rounded-full font-medium transition-all">
                  Book Now
                </button>
              </Link>
              <Link href="/browse">
                <button className="border border-gray-400 hover:border-gray-700 text-gray-700 px-6 py-3 rounded-full font-medium transition-all">
                  View All Locations
                </button>
              </Link>
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="rounded-2xl overflow-hidden shadow-xl h-72"
          >
            <img
              src="https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=800&q=80"
              alt="salon location"
              className="w-full h-full object-cover grayscale"
            />
          </motion.div>
        </div>
      </section>

      {/* LUXURIOUS SECTION */}
      <section className="py-24 px-10 bg-white relative overflow-hidden">
        <div className="absolute top-8 left-0 text-[120px] font-bold text-gray-100 select-none pointer-events-none leading-none">
          LUXURIOUS
        </div>
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-16 items-center relative z-10">
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="rounded-2xl overflow-hidden h-96 shadow-xl"
          >
            <img
              src="https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&q=80"
              alt="luxurious"
              className="w-full h-full object-cover grayscale"
            />
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl font-serif font-bold text-gray-900 mb-2">
              What makes Us
            </h2>
            <h2 className="text-4xl font-serif font-bold text-[#E8714A] mb-6">
              Different
            </h2>
            <p className="text-gray-600 leading-relaxed mb-8">
              Upscale salon with a great price. When we say that, we completely
              mean it. Our prices are affordable and at the same time what we
              offer, compare to any competitor, is the best bang for the buck.
              Check out what makes us different!
            </p>
            <a href="#services">
              <button className="flex items-center gap-2 text-[#E8714A] font-medium hover:gap-4 transition-all">
                Learn More →
              </button>
            </a>
          </motion.div>
        </div>
      </section>

      {/* PREMIUM MARQUEE */}
      <div className="py-8 overflow-hidden border-y border-gray-200">
        <div className="flex animate-marquee-reverse whitespace-nowrap">
          {Array(6).fill("PREMIUM & ELEGANT ✦ ").map((text, i) => (
            <span key={i} className="text-5xl font-bold tracking-widest text-gray-100 mx-6">
              {text}
            </span>
          ))}
        </div>
      </div>

      {/* OUR SERVICES */}
      <section id="services" className="py-24 px-10 bg-white relative overflow-hidden">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl font-serif font-bold text-gray-900 mb-2">
              Our <span className="text-[#E8714A]">Services</span>
            </h2>
            <p className="text-gray-600 leading-relaxed mb-6">
              StyleBook is a full service barbershop. We offer hair cuts for men
              and boys. We also offer shaving, coloring, waxing as well. There
              are combo services offered at a discounted prices when done
              together. We also offer club memberships which will help you save
              up to 40%.
            </p>
            <div className="space-y-3 mb-8">
              {["Haircut & Styling", "Beard Trim & Shave", "Hair Coloring", "Scalp Treatment"].map((service) => (
                <div key={service} className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-[#E8714A]" />
                  <span className="text-gray-700">{service}</span>
                </div>
              ))}
            </div>
            <Link href="/browse">
              <button className="flex items-center gap-2 text-[#E8714A] font-medium hover:gap-4 transition-all">
                Learn More →
              </button>
            </Link>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="rounded-2xl overflow-hidden h-96 shadow-xl"
          >
            <img
              src="https://images.unsplash.com/photo-1622286342621-4bd786c2447c?w=800&q=80"
              alt="services"
              className="w-full h-full object-cover grayscale"
            />
          </motion.div>
        </div>
      </section>

      {/* REVIEWS */}
      <section className="py-24 px-10 bg-[#f5f0eb]">
        <div className="max-w-6xl mx-auto text-center mb-12">
          <h2 className="text-4xl font-serif font-bold text-gray-900 mb-2">
            Voices of <span className="text-[#E8714A]">Satisfaction</span>
          </h2>
          <p className="text-gray-500">
            Explore what our customers say about StyleBook
          </p>
        </div>
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { name: "Rahul S.", rating: 4.9, text: "Amazing experience! The stylist was professional and the haircut was exactly what I wanted. Will definitely come back!" },
            { name: "Mark T.", rating: 4.8, text: "Best barbershop in town. The atmosphere is premium, staff is friendly, and the results speak for themselves." },
            { name: "Arjun M.", rating: 5.0, text: "Absolutely love this place. The attention to detail is incredible. My go-to salon for every visit." },
          ].map((review, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="bg-white rounded-2xl p-6 shadow-sm"
            >
              <div className="text-4xl text-[#E8714A] mb-4">"</div>
              <p className="text-gray-600 leading-relaxed mb-6">{review.text}</p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#E8714A] to-orange-300 flex items-center justify-center text-white font-bold">
                  {review.name[0]}
                </div>
                <div>
                  <p className="font-bold text-gray-900">{review.name}</p>
                  <div className="flex items-center gap-1">
                    <span className="text-[#E8714A]">★</span>
                    <span className="text-sm text-gray-500">{review.rating}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* MEET THE TEAM */}
      <section className="py-24 px-10 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-serif font-bold text-gray-900 mb-2">
              Meet The <span className="text-[#E8714A]">Team</span>
            </h2>
            <p className="text-gray-500 max-w-xl mx-auto">
              Our team is one of the best in the industry. They are highly skilled,
              professional and very experienced hair stylists.
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { name: "Frank", role: "Hair Designer", img: "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=400&q=80" },
              { name: "Bakalow", role: "Hair Designer", img: "https://images.unsplash.com/photo-1633681926022-84c23e8cb2d6?w=400&q=80" },
              { name: "Sarah", role: "Color Specialist", img: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=400&q=80" },
              { name: "Priya", role: "Curl Expert", img: "https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?w=400&q=80" },
            ].map((member, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="group relative overflow-hidden rounded-2xl"
              >
                <div className="h-64 overflow-hidden">
                  <img
                    src={member.img}
                    alt={member.name}
                    className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4">
                  <p className="text-white font-bold">{member.name}</p>
                  <p className="text-[#E8714A] text-sm">{member.role}</p>
                </div>
              </motion.div>
            ))}
          </div>
          <div className="text-center mt-8">
            <Link href="/browse">
              <button className="flex items-center gap-2 text-[#E8714A] font-medium mx-auto hover:gap-4 transition-all">
                Learn More →
              </button>
            </Link>
          </div>
        </div>
      </section>

      {/* ORANGE MARQUEE */}
      <div className="bg-[#E8714A] py-4 overflow-hidden">
        <div className="flex animate-marquee whitespace-nowrap">
          {Array(6).fill("STYLEBOOK SALOON FOR MEN ✦ ").map((text, i) => (
            <span key={i} className="text-2xl font-bold tracking-widest text-white/90 mx-4">
              {text}
            </span>
          ))}
        </div>
      </div>

      {/* CONTACT */}
      <section id="contact" className="py-24 px-10 bg-[#f5f0eb]">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="rounded-2xl overflow-hidden h-80 shadow-xl"
          >
            <img
              src="https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&q=80"
              alt="contact"
              className="w-full h-full object-cover grayscale"
            />
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl font-serif font-bold text-gray-900 mb-6">
              Contact <span className="text-[#E8714A]">Us</span>
            </h2>
            <p className="text-gray-600 mb-6">
              StyleBook is a sleek hair grooming salon for men located in your
              city. We like to make your experience better.
            </p>
            <div className="space-y-3 text-gray-700">
              <p>📍 Your City, Your Address</p>
              <p>📞 +91 98765 43210</p>
              <p>✉️ hello@stylebook.com</p>
            </div>
            <div className="flex gap-4 mt-8">
              <Link href="/register">
                <button className="bg-[#E8714A] hover:bg-[#d4613a] text-white px-8 py-3 rounded-full font-medium transition-all">
                  Book Now
                </button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#0a0a0a] pt-16 pb-8 px-10">
        <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 mb-12 text-gray-400 text-sm">
          <div>
            <h3 className="text-white font-bold text-lg mb-4">StyleBook</h3>
            <p className="leading-relaxed">
              StyleBook is a sleek hair grooming salon for men.
            </p>
          </div>
          <div>
            <h3 className="text-white font-bold mb-4">Working Hours</h3>
            <div className="space-y-1">
              <p>Mon - Fri: 9am - 9pm</p>
              <p>Sat: 10am - 8pm</p>
              <p>Sun: 10am - 6pm</p>
            </div>
          </div>
          <div>
            <h3 className="text-white font-bold mb-4">Quick Links</h3>
            <div className="space-y-2">
              <a href="#home" className="block hover:text-[#E8714A] transition-colors">Home</a>
              <a href="#about" className="block hover:text-[#E8714A] transition-colors">About</a>
              <a href="#services" className="block hover:text-[#E8714A] transition-colors">Services</a>
              <a href="#contact" className="block hover:text-[#E8714A] transition-colors">Contact</a>
              <Link href="/login" className="block hover:text-[#E8714A] transition-colors">Login</Link>
            </div>
          </div>
          <div>
            <h3 className="text-white font-bold mb-4">Terms & Legal</h3>
            <div className="space-y-2">
              <p className="hover:text-[#E8714A] cursor-pointer transition-colors">Terms & Usage</p>
              <p className="hover:text-[#E8714A] cursor-pointer transition-colors">Copyrights</p>
              <p className="hover:text-[#E8714A] cursor-pointer transition-colors">Privacy Policy</p>
            </div>
          </div>
        </div>
        <div className="border-t border-gray-800 pt-8">
          <p className="text-[120px] font-bold text-[#E8714A]/20 text-center leading-none select-none">
            StyleBook
          </p>
          <p className="text-center text-gray-600 text-sm mt-4">
            © 2025 StyleBook. All Rights Reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}