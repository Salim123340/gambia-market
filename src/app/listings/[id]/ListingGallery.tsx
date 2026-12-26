"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";

type ListingGalleryProps = {
  media: string[];
  title: string;
};

function isVideoUrl(url: string): boolean {
  const cleanUrl = url.split("#")[0].split("?")[0];
  const extension = cleanUrl.split(".").pop()?.toLowerCase();
  return ["mp4", "mov", "webm", "quicktime"].includes(extension || "");
}

function ensureVideoPosterParam(url: string): string {
  if (!isVideoUrl(url)) return url;
  if (url.includes("#t=")) return url;
  return `${url}#t=0.001`;
}

export default function ListingGallery({ media, title }: ListingGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [videoError, setVideoError] = useState(false);

  if (!media || media.length === 0) {
    return <div className="detail-no-image">No photos or videos provided</div>;
  }

  const currentUrl = media[selectedIndex] || media[0];
  const isVideo = isVideoUrl(currentUrl);

  const handleNext = useCallback(() => {
    setSelectedIndex((prev) => (prev + 1) % media.length);
    setZoomLevel(1);
    setVideoError(false);
  }, [media.length]);

  const handlePrev = useCallback(() => {
    setSelectedIndex((prev) => (prev - 1 + media.length) % media.length);
    setZoomLevel(1);
    setVideoError(false);
  }, [media.length]);

  useEffect(() => {
    if (!lightboxOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setLightboxOpen(false);
        setZoomLevel(1);
      }
      if (e.key === "ArrowRight") handleNext();
      if (e.key === "ArrowLeft") handlePrev();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxOpen, handleNext, handlePrev]);

  return (
    <>
      <section className="detail-gallery" aria-label="Listing media gallery">
        <div
          className={`main-media-container ${isVideo ? "bg-black" : "bg-gray-100 flex items-center justify-center"}`}
          onClick={() => {
            if (!isVideo) {
              setZoomLevel(1);
              setLightboxOpen(true);
            }
          }}
          style={{ cursor: isVideo ? "default" : "zoom-in" }}
        >
          {isVideo ? (
            videoError ? (
              <div className="flex flex-col items-center justify-center p-6 text-center text-white bg-zinc-900 w-full h-full min-h-[300px]">
                <p className="text-sm font-semibold mb-3">Unable to play video directly in browser.</p>
                <a
                  href={currentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-bold transition"
                >
                  Download / Open Video Link &rarr;
                </a>
              </div>
            ) : (
              <video
                key={currentUrl}
                controls
                playsInline
                preload="metadata"
                className="w-full h-full max-h-[500px] object-contain bg-black"
                onError={() => setVideoError(true)}
              >
                <source src={currentUrl} type="video/mp4" />
                <source src={currentUrl} type="video/quicktime" />
                <source src={currentUrl} type="video/webm" />
                Your browser does not support the video tag.
              </video>
            )
          ) : (
            <Image
              key={currentUrl}
              src={currentUrl}
              alt={`${title} - media ${selectedIndex + 1}`}
              fill
              sizes="(max-width: 1200px) 100vw, 1200px"
              style={{ objectFit: "contain" }}
              priority={selectedIndex === 0}
              loading={selectedIndex === 0 ? "eager" : "lazy"}
            />
          )}
          {!isVideo && (
            <div className="absolute bottom-3 right-3 bg-black/60 text-white px-2.5 py-1 rounded-md text-xs font-semibold pointer-events-none">
              Click to Zoom
            </div>
          )}
        </div>

        {media.length > 1 && (
          <div className="thumbnail-grid" role="tablist" aria-label="Media thumbnails">
            {media.map((url, index) => {
              const isThumbVideo = isVideoUrl(url);
              const isActive = index === selectedIndex;

              return (
                <button
                  key={url}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`View media item ${index + 1}`}
                  className={`thumbnail-button relative ${isActive ? "active" : ""}`}
                  onClick={() => {
                    setSelectedIndex(index);
                    setZoomLevel(1);
                    setVideoError(false);
                  }}
                >
                  {isThumbVideo ? (
                    <>
                      <video
                        src={ensureVideoPosterParam(url)}
                        preload="metadata"
                        muted
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40 text-white pointer-events-none">
                        <svg className="w-6 h-6 drop-shadow" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                      </div>
                    </>
                  ) : (
                    <Image
                      src={url}
                      alt={`${title} thumbnail ${index + 1}`}
                      width={100}
                      height={100}
                      loading="lazy"
                      style={{ objectFit: "cover" }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Full-Screen Zoom / Lightbox Modal */}
      {lightboxOpen && !isVideoUrl(currentUrl) && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center justify-center select-none"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setLightboxOpen(false);
              setZoomLevel(1);
            }
          }}
        >
          {/* Top Header Bar */}
          <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-6 py-4 bg-gradient-to-b from-black/85 to-transparent z-20 text-white">
            <div className="text-sm font-medium">
              {selectedIndex + 1} / {media.length}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setZoomLevel((prev) => (prev === 1 ? 1.5 : prev === 1.5 ? 2 : 1));
                }}
                className="px-3 py-1.5 rounded bg-white/20 hover:bg-white/30 text-xs font-semibold transition"
                title="Toggle Zoom"
              >
                {zoomLevel === 1 ? "Zoom 1.5x" : zoomLevel === 1.5 ? "Zoom 2x" : "Reset Zoom"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLightboxOpen(false);
                  setZoomLevel(1);
                }}
                className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white text-xl font-bold transition"
                aria-label="Close lightbox"
              >
                &times;
              </button>
            </div>
          </div>

          {/* Previous Arrow */}
          {media.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handlePrev();
              }}
              className="absolute left-4 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-white/10 hover:bg-white/30 text-white flex items-center justify-center text-2xl transition"
              aria-label="Previous image"
            >
              &#8249;
            </button>
          )}

          {/* Next Arrow */}
          {media.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleNext();
              }}
              className="absolute right-4 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-white/10 hover:bg-white/30 text-white flex items-center justify-center text-2xl transition"
              aria-label="Next image"
            >
              &#8250;
            </button>
          )}

          {/* Main Lightbox Image Container with Scroll/Pan support */}
          <div 
            className="w-full h-full overflow-auto flex items-center justify-center p-12"
            onClick={() => {
              setZoomLevel((prev) => (prev === 1 ? 2 : 1));
            }}
          >
            <div 
              className="relative transition-transform duration-200 ease-out flex items-center justify-center min-w-[300px] min-h-[300px]"
              style={{
                transform: `scale(${zoomLevel})`,
                transformOrigin: "center center",
                cursor: zoomLevel > 1 ? "zoom-out" : "zoom-in",
                maxWidth: "85vw",
                maxHeight: "85vh",
                width: "800px",
                height: "600px",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <Image
                key={currentUrl}
                src={currentUrl}
                alt={`${title} - Lightbox zoom ${selectedIndex + 1}`}
                fill
                sizes="100vw"
                style={{ objectFit: "contain" }}
                priority
                onClick={() => {
                  setZoomLevel((prev) => (prev === 1 ? 1.5 : prev === 1.5 ? 2 : 1));
                }}
              />
            </div>
          </div>

          {/* Bottom Hint */}
          <div className="absolute bottom-4 left-0 right-0 text-center text-white/70 text-xs pointer-events-none z-20">
            Use Escape to close, arrows to navigate, or click image to zoom.
          </div>
        </div>
      )}
    </>
  );
}
