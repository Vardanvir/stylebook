"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { db, storage } from "@/lib/firebase/config";
import { collection, query, where, getDocs, doc, updateDoc, arrayUnion } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

interface MediaItem {
  url: string;
  type: "image" | "video";
  caption: string;
  uploadedAt: string;
}

export default function SalonMediaPage() {
  const { user, role, loading } = useAuthStore();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [salonId, setSalonId] = useState<string | null>(null);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [caption, setCaption] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && !user) router.push("/login");
    if (!loading && role !== "salon") router.push("/browse");
  }, [user, role, loading, router]);

  useEffect(() => {
    const fetchSalon = async () => {
      if (!user) return;
      try {
        const q = query(
          collection(db, "salons"),
          where("ownerId", "==", user.uid)
        );
        const snapshot = await getDocs(q);
        if (!snapshot.empty) {
          const salon = snapshot.docs[0];
          setSalonId(salon.id);
          const data = salon.data();
          setMedia(data.media || []);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setFetching(false);
      }
    };
    if (user) fetchSalon();
  }, [user]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isImage = file.type.startsWith("image/");
    const isVideo = file.type.startsWith("video/");
    if (!isImage && !isVideo) {
      toast.error("Please select an image or video file");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      toast.error("File size must be under 50MB");
      return;
    }
    setSelectedFile(file);
    const url = URL.createObjectURL(file);
    setPreview(url);
  };

  const handleUpload = async () => {
    if (!selectedFile || !salonId) return;
    setUploading(true);
    try {
      const isVideo = selectedFile.type.startsWith("video/");
      const path = `salons/${salonId}/media/${Date.now()}_${selectedFile.name}`;
      const storageRef = ref(storage, path);
      await uploadBytes(storageRef, selectedFile);
      const url = await getDownloadURL(storageRef);

      const newItem: MediaItem = {
        url,
        type: isVideo ? "video" : "image",
        caption: caption || "",
        uploadedAt: new Date().toISOString(),
      };

      await updateDoc(doc(db, "salons", salonId), {
        media: arrayUnion(newItem),
      });

      setMedia((prev) => [newItem, ...prev]);
      setPreview(null);
      setSelectedFile(null);
      setCaption("");
      toast.success("Media uploaded successfully!");
    } catch (error) {
      console.error(error);
      toast.error("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleCancel = () => {
    setPreview(null);
    setSelectedFile(null);
    setCaption("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <div className="relative py-16 px-6 overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=1600&q=80"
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
                Salon Portfolio
              </span>
            </div>
            <h2 className="text-4xl font-serif font-bold text-white">
              Media <span className="text-[#E8714A]">Gallery</span>
            </h2>
          </motion.div>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="bg-[#E8714A] hover:bg-[#d4613a] text-white px-6 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2"
          >
            <span>+</span> Add Media
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            onChange={handleFileSelect}
            className="hidden"
          />
        </div>
      </div>

      <main className="max-w-4xl mx-auto px-6 py-10">
        {preview && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 rounded-2xl p-6 border border-[#E8714A]/30 mb-8"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-6 h-0.5 bg-[#E8714A]" />
              <h3 className="text-lg font-serif font-bold text-white">
                New Post
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-xl overflow-hidden bg-black aspect-square">
                {selectedFile?.type.startsWith("video/") ? (
                  <video
                    src={preview}
                    className="w-full h-full object-cover"
                    controls
                  />
                ) : (
                  <img
                    src={preview}
                    alt="preview"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="space-y-4">
                <div>
                  <label className="text-gray-300 text-sm mb-2 block">
                    Caption (optional)
                  </label>
                  <textarea
                    placeholder="Write a caption..."
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    rows={4}
                    className="w-full bg-white/10 border border-white/20 text-white placeholder:text-gray-600 focus:border-[#E8714A] rounded-xl p-3 text-sm resize-none outline-none"
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={handleUpload}
                    disabled={uploading}
                    className="flex-1 bg-[#E8714A] hover:bg-[#d4613a] disabled:opacity-50 text-white py-3 rounded-xl font-medium transition-all"
                  >
                    {uploading ? "Uploading..." : "Share Post"}
                  </button>
                  <button
                    onClick={handleCancel}
                    className="border border-white/20 hover:border-white text-gray-400 hover:text-white px-4 py-3 rounded-xl transition-all"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {fetching ? (
          <div className="grid grid-cols-3 gap-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="aspect-square bg-white/5 rounded-xl animate-pulse"
              />
            ))}
          </div>
        ) : media.length === 0 ? (
          <div className="text-center py-24">
            <div className="text-6xl mb-4">📸</div>
            <p className="text-gray-400 text-xl font-medium">No posts yet</p>
            <p className="text-gray-600 text-sm mt-2 mb-6">
              Share your work to attract more customers
            </p>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="bg-[#E8714A] hover:bg-[#d4613a] text-white px-8 py-3 rounded-full font-medium transition-all"
            >
              Upload First Post
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {media.map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
                className="group relative aspect-square rounded-xl overflow-hidden bg-black cursor-pointer"
              >
                {item.type === "video" ? (
                  <video
                    src={item.url}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <img
                    src={item.url}
                    alt={item.caption}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                )}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-all flex items-end p-3">
                  {item.caption && (
                    <p className="text-white text-xs line-clamp-2">
                      {item.caption}
                    </p>
                  )}
                  {item.type === "video" && (
                    <span className="absolute top-3 right-3 text-white text-lg">
                      ▶
                    </span>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}