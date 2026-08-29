const mongoose = require("mongoose");

// The 5 fixed banner slots that make up the homepage banner grid:
//
//   +-----------+-----------------------+-----------+
//   | left-top  |                       | right-top |
//   +-----------+   main (big, center)  +-----------+
//   |left-bottom|                       |right-bottom|
//   +-----------+-----------------------+-----------+
//
const BANNER_SLOTS = ["main", "left-top", "left-bottom", "right-top", "right-bottom"];

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, default: "" },
    publicId: { type: String, default: "" },
  },
  { _id: false }
);

const bannerSchema = new mongoose.Schema(
  {
    slot: {
      type: String,
      enum: BANNER_SLOTS,
      required: true,
    },
    // Only meaningful for slot "main": since that slot can hold several
    // banners rendered as a carousel, this controls the slide order.
    // Ignored for the other 4 (single-banner) slots.
    order: { type: Number, default: 0 },
    image: { type: imageSchema, default: () => ({}) },
    // A banner can optionally link to a product. Clicking it takes the
    // shopper straight to that product's page.
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      default: null,
    },
    title: { type: String, default: "" },
    subtitle: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
  }
  // Each banner keeps its own auto-generated _id (needed for the "main"
  // slot, which can hold several carousel slides that must be individually
  // addressable from the admin UI).
);

const featuredCategorySchema = new mongoose.Schema(
  {
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    image: { type: imageSchema, default: () => ({}) },
    order: { type: Number, default: 0 },
  },
  { _id: false }
);

const HomepageConfigSchema = new mongoose.Schema(
  {
    banners: {
      type: [bannerSchema],
      default: [],
    },
    featuredCategories: {
      type: [featuredCategorySchema],
      default: [],
    },
  },
  { timestamps: true }
);

HomepageConfigSchema.statics.BANNER_SLOTS = BANNER_SLOTS;

module.exports = mongoose.model("HomepageConfig", HomepageConfigSchema);
module.exports.BANNER_SLOTS = BANNER_SLOTS;
