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
  },
  { _id: false }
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
