const express = require("express");
const router = express.Router();
const homepageController = require("../controllers/homepageController");
const { upload, handleUploadErrors } = require("../utils/uploadsImages");

// Public: fetch the current homepage layout (banners + featured categories)
router.get("/", homepageController.getHomepageConfig);

// Admin: upload a single image (used for a banner or a featured category)
router.post(
  "/upload-image",
  upload.single("image"),
  handleUploadErrors,
  homepageController.uploadImage
);

// Admin: save the 5 banner slots
router.put("/banners", homepageController.updateBanners);

// Admin: save the "Achetez par catégorie" row
router.put("/featured-categories", homepageController.updateFeaturedCategories);

module.exports = (app) => app.use("/api/homepage", router);
