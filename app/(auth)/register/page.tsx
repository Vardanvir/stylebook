"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { registerWithEmail } from "@/lib/firebase/auth";
import { useAuthStore } from "@/store/authStore";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { motion } from "framer-motion";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<"customer" | "salon">("customer");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { setUser, setRole: setAuthRole } = useAuthStore();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await registerWithEmail(email, password, name, role);
      setUser(user);
      setAuthRole(role);
      toast.success("Account created successfully!");
      if (role === "salon") router.push("/dashboard");
      else router.push("/browse");
    } catch (error: unknown) {
      if (error instanceof Error) toast.error(error.message);
      else toast.error("Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex">
      <div className="hidden md:block w-1/2 relative">
        <img
          src="https://images.unsplash.com/photo-1622286342621-4bd786c2447c?w=1200&q=80"
          alt="salon"
          className="w-full h-full object-cover opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#0a0a0a]" />
        <div className="absolute bottom-10 left-10">
          <h2 className="text-5xl font-serif font-bold text-white leading-tight">
            Join The <br />
            <span className="text-[#E8714A]">Community</span>
          </h2>
          <p className="text-gray-300 mt-3 max-w-xs">
            Create your account and start booking today
          </p>
        </div>
      </div>

      <div className="w-full md:w-1/2 flex items-center justify-center px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <div className="mb-8">
            <Link href="/">
              <h1 className="text-3xl font-serif font-bold text-white mb-2">
                Style<span className="text-[#E8714A]">Book</span>
              </h1>
            </Link>
            <p className="text-gray-400">Create your account</p>
          </div>

          <form onSubmit={handleRegister} className="space-y-5">
            <div>
              <Label className="text-gray-300 mb-1 block">Full Name</Label>
              <Input
                type="text"
                placeholder="John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="bg-white/10 border-white/20 text-white placeholder:text-gray-500 focus:border-[#E8714A] rounded-xl h-12"
              />
            </div>
            <div>
              <Label className="text-gray-300 mb-1 block">Email</Label>
              <Input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="bg-white/10 border-white/20 text-white placeholder:text-gray-500 focus:border-[#E8714A] rounded-xl h-12"
              />
            </div>
            <div>
              <Label className="text-gray-300 mb-1 block">Password</Label>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="bg-white/10 border-white/20 text-white placeholder:text-gray-500 focus:border-[#E8714A] rounded-xl h-12 pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                >
                  {showPassword ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 4.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <div>
              <Label className="text-gray-300 mb-2 block">I am a</Label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole("customer")}
                  className={`py-3 px-4 rounded-xl border text-sm font-medium transition-all ${
                    role === "customer"
                      ? "border-[#E8714A] bg-[#E8714A]/10 text-[#E8714A]"
                      : "border-white/20 text-gray-400 hover:border-white/40"
                  }`}
                >
                  Customer
                </button>
                <button
                  type="button"
                  onClick={() => setRole("salon")}
                  className={`py-3 px-4 rounded-xl border text-sm font-medium transition-all ${
                    role === "salon"
                      ? "border-[#E8714A] bg-[#E8714A]/10 text-[#E8714A]"
                      : "border-white/20 text-gray-400 hover:border-white/40"
                  }`}
                >
                  Salon Owner
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#E8714A] hover:bg-[#d4613a] text-white py-3 rounded-xl font-medium transition-all disabled:opacity-50"
            >
              {loading ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <p className="text-center text-gray-500 text-sm mt-6">
            Already have an account?{" "}
            <Link href="/login" className="text-[#E8714A] hover:underline">
              Sign in
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}