import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Play } from "lucide-react";
import api from "../api";

export default function TutorialsPage() {
  const [tutorials, setTutorials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [playingVideoId, setPlayingVideoId] = useState(null);

  useEffect(() => {
    document.title = "Learn & Build Tutorials | KitsIndia";
    api.get("/api/home/tutorials")
      .then((res) => {
        if (Array.isArray(res.data)) {
          setTutorials(res.data);
        }
      })
      .catch((err) => console.error("Error loading Tutorials:", err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-[#fafafa] min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Breadcrumb */}
        <nav className="flex items-center space-x-2 text-xs text-gray-500 bg-white py-3 px-4 rounded-lg shadow-sm border border-gray-100">
          <Link to="/" className="hover:text-[#003e8b] transition-colors">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 text-gray-400" />
          <span className="text-gray-800 font-bold">Video Tutorials Hub</span>
        </nav>

        {/* Page Banner */}
        <div className="bg-[#003e8b] text-white rounded-2xl p-8 shadow-xl relative overflow-hidden">
          <div className="relative z-10 max-w-2xl space-y-2">
            <span className="bg-[#fb7b02] text-[10px] uppercase font-extrabold px-3 py-1 rounded-full tracking-wider">
              Step-by-Step Engineering Guides
            </span>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
              Learn & Build Tutorials Hub
            </h1>
            <p className="text-blue-100 text-xs sm:text-sm leading-relaxed">
              Master microcontroller interfacing, PCB fabrication layouts, sensor wiring, and firmware coding with our video tutorials.
            </p>
          </div>
        </div>

        {/* Tutorials Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="aspect-video bg-gray-200 rounded-xl animate-pulse"></div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tutorials.map((vid) => {
              const videoId = vid.youtubeId || vid.id;
              return (
                <div
                  key={vid.id}
                  className="bg-white border border-gray-200 rounded-xl overflow-hidden group hover:border-[#003e8b] shadow-sm transition-all duration-300"
                >
                  <div className="relative aspect-video bg-gray-950 flex items-center justify-center overflow-hidden">
                    {playingVideoId === videoId ? (
                      <iframe
                        className="w-full h-full border-0 absolute inset-0"
                        src={`https://www.youtube.com/embed/${videoId}?autoplay=1&mute=0&modestbranding=1&rel=0`}
                        title={vid.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      ></iframe>
                    ) : (
                      <>
                        <img
                          src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
                          alt={vid.title}
                          className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-black/45 group-hover:bg-black/60 transition-colors flex items-center justify-center cursor-pointer" onClick={() => setPlayingVideoId(videoId)}>
                          <div className="w-16 h-16 rounded-full bg-[#003e8b]/90 flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform duration-200">
                            <Play className="w-7 h-7 fill-white ml-1" />
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                  <div className="p-4 bg-white">
                    <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#003e8b] bg-blue-600/10 px-2.5 py-1 rounded-full">{vid.category || "General"}</span>
                    <h4 className="font-extrabold text-sm sm:text-base text-gray-800 leading-snug line-clamp-2 mt-2.5">
                      {vid.title}
                    </h4>
                    <div className="flex items-center gap-4 text-xs text-gray-400 mt-3.5 font-bold">
                      <span>⏱️ {vid.duration || "15:00"} mins</span>
                      <span>👀 {vid.views || "10k views"}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>
    </div>
  );
}
