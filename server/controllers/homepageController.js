const mongoose = require("mongoose");
const HomepageConfig = require("../models/HomepageConfig");
const { BANNER_SLOTS } = require("../models/HomepageConfig");
const { uploadToCloudinary, cloudinary } = require("../utils/uploadsImages");

// There is only ever one homepage configuration document. This helper
// fetches it, creating an empty default (with all 5 banner slots present)
// the first time it's needed.
const getOrCreateConfig = async () => {
  let config = await HomepageConfig.findOne();
  if (!config) {
    config = await HomepageConfig.create({
      banners: BANNER_SLOTS.map((slot) => ({ slot })),
      featuredCategories: [],
    });
  } else {
    // Make sure every known *single-banner* slot exists (handles the case
    // where slots are added in a future update). "main" is excluded here
    // because it's a carousel and can legitimately hold 0, 1, or many
    // banners — its presence isn't enforced.
    const singleSlots = BANNER_SLOTS.filter((s) => s !== "main");
    const existingSlots = config.banners.map((b) => b.slot);
    const missing = singleSlots.filter((s) => !existingSlots.includes(s));
    if (missing.length > 0) {
      config.banners.push(...missing.map((slot) => ({ slot })));
      await config.save();
    }
  }
  return config;
};

// GET /api/homepage
// Public endpoint used by the storefront homepage.
exports.getHomepageConfig = async (req, res) => {
  try {
    const config = await getOrCreateConfig();
    const populated = await HomepageConfig.findById(config._id)
      .populate({
        path: "banners.product",
        select: "name images reference sellers",
      })
      .populate({
        path: "featuredCategories.category",
        select: "name subcategories",
      });

    res.status(200).json({ success: true, config: populated });
  } catch (error) {
    console.error("Error fetching homepage config:", error);
    res.status(500).json({ success: false, message: "Failed to fetch homepage configuration" });
  }
};

// POST /api/homepage/upload-image  (multipart, field name: "image")
// Generic image-upload endpoint reused by both the banner editor and the
// featured-category editor in the admin dashboard. Returns the Cloudinary
// url/publicId so the admin UI can attach it to a banner or category before
// saving.
exports.uploadImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No image file provided" });
    }
    const result = await uploadToCloudinary(req.file.buffer);
    res.status(200).json({
      success: true,
      image: { url: result.secure_url, publicId: result.public_id },
    });
  } catch (error) {
    console.error("Error uploading homepage image:", error);
    res.status(500).json({ success: false, message: "Failed to upload image" });
  }
};

// PUT /api/homepage/banners
// Body: { banners: [ { slot, image: {url, publicId} | null, product: id | null, title, subtitle, isActive } ] }
// Replaces the banners array. Only the 5 known slots are accepted; any
// unknown slot in the payload is ignored, and any known slot missing from
// the payload keeps its previous value.
exports.updateBanners = async (req, res) => {
  try {
    const { banners } = req.body;
    if (!Array.isArray(banners)) {
      return res.status(400).json({ success: false, message: "banners must be an array" });
    }

    const config = await getOrCreateConfig();

    for (const incoming of banners) {
      if (!incoming || !BANNER_SLOTS.includes(incoming.slot)) continue;
      // "main" is now a carousel with its own dedicated endpoint
      // (PUT /api/homepage/main-banners) since it can hold several slides.
      if (incoming.slot === "main") continue;

      if (incoming.product && !mongoose.isValidObjectId(incoming.product)) {
        return res.status(400).json({
          success: false,
          message: `Invalid product id for slot "${incoming.slot}"`,
        });
      }

      const existing = config.banners.find((b) => b.slot === incoming.slot);
      const previousPublicId = existing?.image?.publicId;
      const nextImage = incoming.image ?? existing?.image ?? {};

      // If a new image replaced an old one, clean up the old Cloudinary asset.
      if (
        previousPublicId &&
        nextImage?.publicId &&
        nextImage.publicId !== previousPublicId
      ) {
        cloudinary.uploader.destroy(previousPublicId).catch(() => {});
      }

      const updated = {
        slot: incoming.slot,
        image: nextImage,
        product: incoming.product ?? null,
        title: incoming.title ?? existing?.title ?? "",
        subtitle: incoming.subtitle ?? existing?.subtitle ?? "",
        isActive: incoming.isActive ?? existing?.isActive ?? true,
      };

      if (existing) {
        Object.assign(existing, updated);
      } else {
        config.banners.push(updated);
      }
    }

    await config.save();
    const populated = await HomepageConfig.findById(config._id)
      .populate({ path: "banners.product", select: "name images reference sellers" })
      .populate({ path: "featuredCategories.category", select: "name subcategories" });

    res.status(200).json({ success: true, config: populated });
  } catch (error) {
    console.error("Error updating homepage banners:", error);
    res.status(500).json({ success: false, message: "Failed to update banners" });
  }
};

// PUT /api/homepage/main-banners
// Body: { mainBanners: [ { image, product, title, subtitle, isActive } ] }
// Fully replaces the "main" slot's slides with the given list, in order —
// this is what powers the main banner carousel. Each slide can link to a
// different product, exactly like the other banner slots.
exports.updateMainBanners = async (req, res) => {
  try {
    const { mainBanners } = req.body;
    if (!Array.isArray(mainBanners)) {
      return res
        .status(400)
        .json({ success: false, message: "mainBanners must be an array" });
    }

    for (const incoming of mainBanners) {
      if (incoming?.product && !mongoose.isValidObjectId(incoming.product)) {
        return res.status(400).json({
          success: false,
          message: "Invalid product id in main banners",
        });
      }
    }

    const config = await getOrCreateConfig();

    // Clean up Cloudinary assets for slide images that are no longer used.
    const previousMain = config.banners.filter((b) => b.slot === "main");
    const nextPublicIds = new Set(
      mainBanners.map((b) => b.image?.publicId).filter(Boolean)
    );
    previousMain.forEach((b) => {
      const publicId = b.image?.publicId;
      if (publicId && !nextPublicIds.has(publicId)) {
        cloudinary.uploader.destroy(publicId).catch(() => {});
      }
    });

    const otherBanners = config.banners.filter((b) => b.slot !== "main");
    const newMain = mainBanners.map((b, index) => ({
      slot: "main",
      order: index,
      image: b.image || {},
      product: b.product || null,
      title: b.title || "",
      subtitle: b.subtitle || "",
      isActive: b.isActive ?? true,
    }));

    config.banners = [...otherBanners, ...newMain];
    await config.save();

    const populated = await HomepageConfig.findById(config._id)
      .populate({ path: "banners.product", select: "name images reference sellers" })
      .populate({ path: "featuredCategories.category", select: "name subcategories" });

    res.status(200).json({ success: true, config: populated });
  } catch (error) {
    console.error("Error updating main banners:", error);
    res.status(500).json({ success: false, message: "Failed to update main banners" });
  }
};

// PUT /api/homepage/featured-categories
// Body: { featuredCategories: [ { category: id, image: {url, publicId} | null, order } ] }
// Replaces the featuredCategories array entirely — this is the "Achetez par
// catégorie" row on the homepage, fully controlled by the admin.
exports.updateFeaturedCategories = async (req, res) => {
  try {
    const { featuredCategories } = req.body;
    if (!Array.isArray(featuredCategories)) {
      return res
        .status(400)
        .json({ success: false, message: "featuredCategories must be an array" });
    }

    const invalidIds = featuredCategories.filter(
      (fc) => !fc?.category || !mongoose.isValidObjectId(fc.category)
    );
    if (invalidIds.length > 0) {
      return res.status(400).json({ success: false, message: "Invalid category id supplied" });
    }

    const config = await getOrCreateConfig();

    // Clean up Cloudinary assets for images that are no longer referenced.
    const nextPublicIds = new Set(
      featuredCategories.map((fc) => fc.image?.publicId).filter(Boolean)
    );
    config.featuredCategories.forEach((fc) => {
      const publicId = fc.image?.publicId;
      if (publicId && !nextPublicIds.has(publicId)) {
        cloudinary.uploader.destroy(publicId).catch(() => {});
      }
    });

    config.featuredCategories = featuredCategories.map((fc, index) => ({
      category: fc.category,
      image: fc.image ?? {},
      order: typeof fc.order === "number" ? fc.order : index,
    }));

    await config.save();
    const populated = await HomepageConfig.findById(config._id)
      .populate({ path: "banners.product", select: "name images reference sellers" })
      .populate({ path: "featuredCategories.category", select: "name subcategories" });

    res.status(200).json({ success: true, config: populated });
  } catch (error) {
    console.error("Error updating featured categories:", error);
    res.status(500).json({ success: false, message: "Failed to update featured categories" });
  }
};
