import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";

const API_URL = "http://localhost:8000/api/homepage";

/**
 * Renders the 5-slot promotional banner grid used at the top of the
 * homepage, right after the header:
 *
 *   +-----------+-----------------------+-----------+
 *   | left-top  |                       | right-top |
 *   +-----------+   main (big, center)  +-----------+
 *   |left-bottom|                       |right-bottom|
 *   +-----------+-----------------------+-----------+
 *
 * Content (image + linked product) is fully controlled by the admin via
 * the "Homepage" section of the dashboard.
 */
const SLOT_POSITION = {
  "left-top": "md:col-start-1 md:row-start-1",
  "left-bottom": "md:col-start-1 md:row-start-2",
  main: "md:col-start-2 md:row-start-1 md:row-span-2",
  "right-top": "md:col-start-3 md:row-start-1",
  "right-bottom": "md:col-start-3 md:row-start-2",
};

const BannerTile = ({ banner, big, slot, onClick }) => {
  const hasImage = !!banner?.image?.url;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative w-full overflow-hidden rounded-xl bg-gray-100 text-left transition-transform duration-300 ${
        SLOT_POSITION[slot]
      } ${big ? "h-[260px] md:h-full md:min-h-[320px]" : "h-[140px] md:h-full"} ${
        banner?.product || hasImage ? "cursor-pointer" : "cursor-default"
      }`}
      disabled={!banner?.product && !hasImage}
    >
      {hasImage ? (
        <img
          src={banner.image.url}
          alt={banner.title || "Banner"}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-200 text-gray-400 text-sm">
          {big ? "Grande affiche principale" : "Petite affiche"}
        </div>
      )}

      {(banner?.title || banner?.subtitle) && (
        <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/60 via-black/10 to-transparent p-4 md:p-6">
          {banner.title && (
            <h3
              className={`font-bold text-white drop-shadow ${
                big ? "text-xl md:text-3xl" : "text-sm md:text-base"
              }`}
            >
              {banner.title}
            </h3>
          )}
          {banner.subtitle && (
            <p
              className={`text-white/90 drop-shadow ${
                big ? "text-sm md:text-base mt-1" : "text-xs mt-0.5"
              }`}
            >
              {banner.subtitle}
            </p>
          )}
        </div>
      )}
    </button>
  );
};

/**
 * The "main" slot renders as a carousel: same size/position/design as a
 * single big BannerTile, but cycling through several admin-configured
 * slides (each with its own image, title/subtitle and linked product).
 * Auto-advances every 5s and pauses while hovered; also supports manual
 * arrows and dot navigation.
 */
const MainBannerCarousel = ({ slides, onSlideClick }) => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;

  const goTo = useCallback(
    (i) => setIndex(((i % count) + count) % count),
    [count]
  );
  const next = useCallback(() => goTo(index + 1), [goTo, index]);
  const prev = useCallback(() => goTo(index - 1), [goTo, index]);

  useEffect(() => {
    if (count <= 1 || paused) return;
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % count);
    }, 5000);
    return () => clearInterval(timer);
  }, [count, paused]);

  return (
    <div
      className={`group relative w-full overflow-hidden rounded-xl bg-gray-100 text-left transition-transform duration-300 ${SLOT_POSITION.main} h-[260px] md:h-full md:min-h-[320px]`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {slides.map((slide, i) => {
        const slideHasImage = !!slide?.image?.url;
        const clickable = !!slide?.product || slideHasImage;
        return (
          <button
            key={slide._id || i}
            type="button"
            onClick={() => onSlideClick(slide)}
            disabled={!clickable}
            className={`absolute inset-0 transition-opacity duration-700 ${
              i === index ? "opacity-100 z-10" : "opacity-0 pointer-events-none z-0"
            } ${clickable ? "cursor-pointer" : "cursor-default"}`}
          >
            {slideHasImage ? (
              <img
                src={slide.image.url}
                alt={slide.title || "Banner"}
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-200 text-gray-400 text-sm">
                Grande affiche principale
              </div>
            )}

            {(slide?.title || slide?.subtitle) && (
              <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/60 via-black/10 to-transparent p-4 md:p-6">
                {slide.title && (
                  <h3 className="font-bold text-white drop-shadow text-xl md:text-3xl">
                    {slide.title}
                  </h3>
                )}
                {slide.subtitle && (
                  <p className="text-white/90 drop-shadow text-sm md:text-base mt-1">
                    {slide.subtitle}
                  </p>
                )}
              </div>
            )}
          </button>
        );
      })}

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              prev();
            }}
            aria-label="Bannière précédente"
            className="absolute z-20 left-2 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <FaChevronLeft />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              next();
            }}
            aria-label="Bannière suivante"
            className="absolute z-20 right-2 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <FaChevronRight />
          </button>

          <div className="absolute z-20 bottom-3 left-1/2 -translate-x-1/2 flex gap-2">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goTo(i);
                }}
                aria-label={`Aller à la bannière ${i + 1}`}
                className={`h-2 rounded-full transition-all ${
                 i === index 
                  ? "w-5 bg-[#560DF2]" 
                  : "w-2 bg-[#560DF2]/50 hover:bg-[#560DF2]/80"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

const HomeBanners = () => {
  const navigate = useNavigate();
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const res = await axios.get(API_URL);
        const list = (res.data?.config?.banners || []).filter(
          (b) => b.isActive !== false
        );
        setBanners(list);
      } catch (error) {
        console.error("Error fetching homepage banners:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchConfig();
  }, []);

  const mainSlides = banners
    .filter((b) => b.slot === "main" && b?.image?.url)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const bySlot = Object.fromEntries(
    banners.filter((b) => b.slot !== "main").map((b) => [b.slot, b])
  );
  const hasAnyContent = mainSlides.length > 0 || Object.values(bySlot).some((b) => b?.image?.url);

  if (loading || !hasAnyContent) {
    // Nothing configured yet (or still loading) — render nothing rather
    // than an empty placeholder grid on the storefront.
    return null;
  }

  const handleBannerClick = (banner) => {
    if (banner?.product?._id) {
      navigate(`/products/${banner.product._id}`);
    }
  };

  return (
    <section className="px-4 sm:px-8 py-8">
      <div className="flex flex-col gap-4 md:grid md:grid-cols-[1fr_2fr_1fr] md:grid-rows-2 md:h-[420px]">
        {mainSlides.length > 0 && (
          <MainBannerCarousel slides={mainSlides} onSlideClick={handleBannerClick} />
        )}
        <BannerTile
          slot="left-top"
          banner={bySlot["left-top"]}
          onClick={() => handleBannerClick(bySlot["left-top"])}
        />
        <BannerTile
          slot="left-bottom"
          banner={bySlot["left-bottom"]}
          onClick={() => handleBannerClick(bySlot["left-bottom"])}
        />
        <BannerTile
          slot="right-top"
          banner={bySlot["right-top"]}
          onClick={() => handleBannerClick(bySlot["right-top"])}
        />
        <BannerTile
          slot="right-bottom"
          banner={bySlot["right-bottom"]}
          onClick={() => handleBannerClick(bySlot["right-bottom"])}
        />
      </div>
    </section>
  );
};

export default HomeBanners;
