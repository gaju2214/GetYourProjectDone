import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Play, ArrowRight } from "lucide-react";
import api from "../api";

export default function DiyShortsPage() {
  const [shorts, setShorts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [playingShortId, setPlayingShortId] = useState(null);

  useEffect(() => {
    document.title = "DIY Projects & Video Shorts | KitsIndia";
    api.get("/api/home/diy-shorts")
      .then((res) => {
        if (Array.isArray(res.data)) {
          setShorts(res.data);
        }
      })
      .catch((err) => console.error("Error loading DIY Shorts:", err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-[#fafafa] min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Breadcrumb */}
        <nav className="flex items-center space-x-2 text-xs text-gray-500 bg-white py-3 px-4 rounded-lg shadow-sm border border-gray-100">
          <Link to="/" className="hover:text-[#003e8b] transition-colors">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 text-gray-400" />
          <span className="text-gray-800 font-bold">DIY Shorts Shelf</span>
        </nav>

        {/* Page Banner */}
        <div className="bg-[#111] text-white rounded-2xl p-8 border border-gray-800 shadow-xl relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(251,123,2,0.15),rgba(0,0,0,0))]"></div>
          <div className="relative z-10 max-w-2xl space-y-2">
            <span className="bg-[#fb7b02] text-[10px] uppercase font-extrabold px-3 py-1 rounded-full tracking-wider">
              60-Second Micro Guides
            </span>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
              DIY Projects & Shorts Gallery
            </h1>
            <p className="text-gray-400 text-xs sm:text-sm leading-relaxed">
              Explore hands-on 60-second video guides, robotics assembly demos, and microcontroller firmware micro-tutorials.
            </p>
          </div>
        </div>

        {/* Video Shorts Grid */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="aspect-[9/16] bg-gray-200 rounded-xl animate-pulse"></div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {shorts.map((short) => {
              const videoId = short.youtubeId || short.id;
              return (
                <div
                  key={short.id}
                  className="relative w-full aspect-[9/16] rounded-xl overflow-hidden bg-black shadow-sm border border-gray-200 group hover:border-[#003e8b] hover:shadow-lg transition-all duration-300"
                >
                  {playingShortId === videoId ? (
                    <iframe
                      className="w-full h-full border-0 absolute inset-0"
                      src={`https://www.youtube.com/embed/${videoId}?autoplay=1&mute=0&modestbranding=1&rel=0`}
                      title={short.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    ></iframe>
                  ) : (
                    <>
                      <img
                        src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
                        alt={short.title}
                        className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-black/35 group-hover:bg-black/50 transition-colors flex items-center justify-center cursor-pointer" onClick={() => setPlayingShortId(videoId)}>
                        <div className="w-14 h-14 rounded-full bg-red-600 flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform duration-200">
                          <Play className="w-6 h-6 fill-white ml-0.5" />
                        </div>
                      </div>
                      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-4 flex flex-col justify-end text-white">
                        <span className="text-[10px] font-black uppercase tracking-widest text-[#003e8b]">{short.likes || "2k likes"}</span>
                        <h4 className="font-extrabold text-[11px] sm:text-xs leading-snug line-clamp-2 mt-0.5">{short.title}</h4>
                        <span className="text-[9px] text-gray-400 mt-1 font-bold">{short.views || "45k views"}</span>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}

      </div>
    </div>
  );
}
