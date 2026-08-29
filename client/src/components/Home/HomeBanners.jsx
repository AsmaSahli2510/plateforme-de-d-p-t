import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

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

  const bySlot = Object.fromEntries(banners.map((b) => [b.slot, b]));
  const hasAnyContent = banners.some((b) => b?.image?.url);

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
    <section className="container mx-auto px-4 py-8">
      <div className="flex flex-col gap-4 md:grid md:grid-cols-[1fr_2fr_1fr] md:grid-rows-2 md:h-[420px]">
        <BannerTile
          big
          slot="main"
          banner={bySlot.main}
          onClick={() => handleBannerClick(bySlot.main)}
        />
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
