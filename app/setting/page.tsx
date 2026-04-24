"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { logout } from "@/lib/firebase/auth";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db, auth } from "@/lib/firebase/config";
import { updatePassword, reauthenticateWithCredential, EmailAuthProvider } from "firebase/auth";
import { motion } from "framer-motion";

export default function SettingsPage() {
  const { user, role, loading, setUser, setRole } = useAuthStore();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<"profile" | "password" | "notifications" | "danger">("profile");

  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [notifBookings, setNotifBookings] = useState(true);
  const [notifPromos, setNotifPromos] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading, router]);

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) return;
      const snapshot = await getDoc(doc(db, "users", user.uid));
      if (snapshot.exists()) {
        const data = snapshot.data();
        setDisplayName(data.displayName || "");
        setPhone(data.phone || "");
      }
    };
    if (user) fetchProfile();
  }, [user]);

  const handleSaveProfile = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, "users", user.uid), { displayName, phone });
      toast.success("Profile updated!");
    } catch (error) {
      console.error(error);
      toast.error("Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!newPassword || !currentPassword) {
      toast.error("Please fill all fields");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (!user?.email) return;
    setChangingPassword(true);
    try {
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(auth.currentUser!, credential);
      await updatePassword(auth.currentUser!, newPassword);
      toast.success("Password changed successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error: unknown) {
      if (error instanceof Error) toast.error(error.message);
      else toast.error("Failed to change password");
    } finally {
      setChangingPassword(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setRole(null);
    router.push("/");
  };

  const handleDeleteAccount = async () => {
    const confirm = window.confirm(
      "Are you sure you want to delete your account? This cannot be undone."
    );
    if (!confirm) return;
    try {
      const { deleteDoc, doc: firestoreDoc } = await import("firebase/firestore");
      await deleteDoc(firestoreDoc(db, "users", user!.uid));
      await auth.currentUser?.delete();
      setUser(null);
      setRole(null);
      router.push("/");
      toast.success("Account deleted");
    } catch (error: unknown) {
      if (error instanceof Error) toast.error(error.message);
      else toast.error("Failed to delete account. Please re-login and try again.");
    }
  };

  const EyeIcon = ({ show }: { show: boolean }) =>
    show ? (
      <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 4.411m0 0L21 21" />
      </svg>
    ) : (
      <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
      </svg>
    );

  const tabs = [
    { id: "profile", label: "Profile", icon: "👤" },
    { id: "password", label: "Password", icon: "🔒" },
    { id: "notifications", label: "Notifications", icon: "🔔" },
    { id: "danger", label: "Danger Zone", icon: "⚠️" },
  ];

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
        <div className="relative max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-0.5 bg-[#E8714A]" />
              <span className="text-sm tracking-widest text-gray-400 uppercase">
                Account
              </span>
            </div>
            <h2 className="text-4xl font-serif font-bold text-white">
              <span className="text-[#E8714A]">Settings</span>
            </h2>
          </motion.div>
        </div>
      </div>

      <main className="max-w-4xl mx-auto px-6 py-10">
        <div className="flex flex-col md:flex-row gap-8">
          <div className="md:w-56 flex-shrink-0">
            <div className="bg-white/5 rounded-2xl border border-white/10 overflow-hidden">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`w-full flex items-center gap-3 px-5 py-4 text-sm font-medium transition-all border-b border-white/5 last:border-0 ${
                    activeTab === tab.id
                      ? "bg-[#E8714A]/10 text-[#E8714A] border-l-2 border-l-[#E8714A]"
                      : "text-gray-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <span>{tab.icon}</span>
                  {tab.label}
                </button>
              ))}
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-5 py-4 text-sm font-medium text-red-400 hover:bg-red-500/10 transition-all"
              >
                <span>🚪</span>
                Sign Out
              </button>
            </div>
          </div>

          <div className="flex-1">
            {activeTab === "profile" && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white/5 rounded-2xl p-6 border border-white/10 space-y-5"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-6 h-0.5 bg-[#E8714A]" />
                  <h3 className="text-lg font-serif font-bold text-white">
                    Profile Information
                  </h3>
                </div>

                <div className="flex items-center gap-4 p-4 bg-white/5 rounded-xl border border-white/10">
                  <div className="w-16 h-16 rounded-full bg-[#E8714A] flex items-center justify-center text-white text-2xl font-bold flex-shrink-0">
                    {displayName?.charAt(0)?.toUpperCase() || "U"}
                  </div>
                  <div>
                    <p className="font-bold text-white">{displayName}</p>
                    <p className="text-gray-500 text-sm">{user?.email}</p>
                    <span className="inline-block mt-1 px-3 py-0.5 bg-[#E8714A]/10 text-[#E8714A] border border-[#E8714A]/20 rounded-full text-xs">
                      {role}
                    </span>
                  </div>
                </div>

                <div>
                  <Label className="text-gray-300 mb-2 block">
                    Display Name
                  </Label>
                  <Input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="bg-white/10 border-white/20 text-white focus:border-[#E8714A] rounded-xl h-12"
                  />
                </div>
                <div>
                  <Label className="text-gray-300 mb-2 block">Email</Label>
                  <Input
                    value={user?.email || ""}
                    disabled
                    className="bg-white/5 border-white/10 text-gray-500 rounded-xl h-12 cursor-not-allowed"
                  />
                  <p className="text-gray-600 text-xs mt-1">
                    Email cannot be changed
                  </p>
                </div>
                <div>
                  <Label className="text-gray-300 mb-2 block">
                    Phone Number
                  </Label>
                  <Input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="bg-white/10 border-white/20 text-white placeholder:text-gray-600 focus:border-[#E8714A] rounded-xl h-12"
                  />
                </div>
                <button
                  onClick={handleSaveProfile}
                  disabled={saving}
                  className="w-full bg-[#E8714A] hover:bg-[#d4613a] disabled:opacity-50 text-white py-3 rounded-xl font-medium transition-all"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </motion.div>
            )}

            {activeTab === "password" && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white/5 rounded-2xl p-6 border border-white/10 space-y-5"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-6 h-0.5 bg-[#E8714A]" />
                  <h3 className="text-lg font-serif font-bold text-white">
                    Change Password
                  </h3>
                </div>

                {[
                  { label: "Current Password", value: currentPassword, setter: setCurrentPassword, show: showCurrent, toggle: () => setShowCurrent(!showCurrent) },
                  { label: "New Password", value: newPassword, setter: setNewPassword, show: showNew, toggle: () => setShowNew(!showNew) },
                  { label: "Confirm New Password", value: confirmPassword, setter: setConfirmPassword, show: showConfirm, toggle: () => setShowConfirm(!showConfirm) },
                ].map((field) => (
                  <div key={field.label}>
                    <Label className="text-gray-300 mb-2 block">
                      {field.label}
                    </Label>
                    <div className="relative">
                      <Input
                        type={field.show ? "text" : "password"}
                        placeholder="••••••••"
                        value={field.value}
                        onChange={(e) => field.setter(e.target.value)}
                        className="bg-white/10 border-white/20 text-white placeholder:text-gray-600 focus:border-[#E8714A] rounded-xl h-12 pr-12"
                      />
                      <button
                        type="button"
                        onClick={field.toggle}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                      >
                        <EyeIcon show={field.show} />
                      </button>
                    </div>
                  </div>
                ))}

                <button
                  onClick={handleChangePassword}
                  disabled={changingPassword}
                  className="w-full bg-[#E8714A] hover:bg-[#d4613a] disabled:opacity-50 text-white py-3 rounded-xl font-medium transition-all"
                >
                  {changingPassword ? "Changing..." : "Change Password"}
                </button>
              </motion.div>
            )}

            {activeTab === "notifications" && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white/5 rounded-2xl p-6 border border-white/10 space-y-4"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-6 h-0.5 bg-[#E8714A]" />
                  <h3 className="text-lg font-serif font-bold text-white">
                    Notifications
                  </h3>
                </div>

                {[
                  { label: "Booking updates", desc: "Get notified when your booking status changes", value: notifBookings, setter: setNotifBookings },
                  { label: "Promotions & offers", desc: "Receive special offers and discounts", value: notifPromos, setter: setNotifPromos },
                ].map((notif) => (
                  <div
                    key={notif.label}
                    className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/10"
                  >
                    <div>
                      <p className="text-white font-medium">{notif.label}</p>
                      <p className="text-gray-500 text-sm mt-0.5">
                        {notif.desc}
                      </p>
                    </div>
                    <button
                      onClick={() => notif.setter(!notif.value)}
                      className={`relative w-12 h-6 rounded-full transition-all ${
                        notif.value ? "bg-[#E8714A]" : "bg-white/20"
                      }`}
                    >
                      <span
                        className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${
                          notif.value ? "left-7" : "left-1"
                        }`}
                      />
                    </button>
                  </div>
                ))}
              </motion.div>
            )}

            {activeTab === "danger" && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-red-500/5 rounded-2xl p-6 border border-red-500/20 space-y-4"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-6 h-0.5 bg-red-500" />
                  <h3 className="text-lg font-serif font-bold text-white">
                    Danger Zone
                  </h3>
                </div>

                <div className="p-4 bg-white/5 rounded-xl border border-red-500/20">
                  <p className="text-white font-medium mb-1">
                    Delete Account
                  </p>
                  <p className="text-gray-500 text-sm mb-4">
                    Permanently delete your account and all associated data.
                    This action cannot be undone.
                  </p>
                  <button
                    onClick={handleDeleteAccount}
                    className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-xl text-sm font-medium transition-all"
                  >
                    Delete My Account
                  </button>
                </div>

                <div className="p-4 bg-white/5 rounded-xl border border-white/10">
                  <p className="text-white font-medium mb-1">Sign Out</p>
                  <p className="text-gray-500 text-sm mb-4">
                    Sign out from your current session.
                  </p>
                  <button
                    onClick={handleLogout}
                    className="border border-white/20 hover:border-white text-gray-300 hover:text-white px-6 py-2 rounded-xl text-sm font-medium transition-all"
                  >
                    Sign Out
                  </button>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}