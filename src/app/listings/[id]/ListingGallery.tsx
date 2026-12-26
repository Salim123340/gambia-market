"use client";

import { useState } from "react";
import Image from "next/image";

type ListingGalleryProps = {
  media: string[];
  title: string;
};

function isVideoUrl(url: string): boolean {
  const extension = url.split(".").pop()?.toLowerCase().split("?")[0];
  return ["mp4", "mov", "webm", "quicktime"].includes(extension || "");
}

export default function ListingGallery({ media, title }: ListingGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (!media || media.length === 0) {
    return <div className="detail-no-image">No photos or videos provided</div>;
  }

  const currentUrl = media[selectedIndex] || media[0];
  const isVideo = isVideoUrl(currentUrl);

  return (
    <section className="detail-gallery" aria-label="Listing media gallery">
      <div className="main-media-container">
        {isVideo ? (
          <video
            key={currentUrl}
            controls
            playsInline
            preload="metadata"
            className="w-full h-full object-contain"
          >
            <source src={currentUrl} />
            Your browser does not support the video tag.
          </video>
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
                className={`thumbnail-button ${isActive ? "active" : ""}`}
                onClick={() => setSelectedIndex(index)}
              >
                {isThumbVideo ? (
                  <video
                    src={`${url}#t=0.5`}
                    preload="metadata"
                    muted
                    className="w-full h-full object-cover"
                  />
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
  );
}
