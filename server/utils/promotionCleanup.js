const mongoose = require("mongoose");
const Promotion = require("../models/Promotion");
const Product = require("../models/Product");

/**
 * Deactivates expired promotions and reverts any product that was showing
 * that promotion back to its normal ("basic") state:
 *  - Promotion.isActive -> false (document itself is kept for history)
 *  - Product.sellers[].activePromotion -> null (product is no longer "on sale")
 *  - Product.sellers[].promotions[].isActive -> false (kept in history list)
 *
 * This also cleans up any pre-existing dangling references that were created
 * before the TTL auto-delete behaviour was removed (i.e. a promotionId that
 * no longer points to any Promotion document at all).
 */
async function deactivateExpiredPromotions() {
  const now = new Date();

  try {
    // 1) Find promotions that are past their end date but still flagged active
    const expiredPromotions = await Promotion.find({
      endDate: { $lt: now },
      isActive: true,
    }).select("_id");

    const expiredIds = expiredPromotions.map((p) => p._id);

    // 2) Also find any promotion references on products that point to a
    // Promotion document which no longer exists (legacy dangling refs from
    // before the TTL index was removed).
    const existingPromotionIds = new Set(
      (await Promotion.find({}).select("_id")).map((p) => p._id.toString())
    );

    const productsWithRefs = await Product.find({
      $or: [
        { "sellers.activePromotion": { $ne: null } },
        { "sellers.promotions.0": { $exists: true } },
      ],
    }).select("sellers");

    const danglingIds = new Set();
    for (const product of productsWithRefs) {
      for (const seller of product.sellers) {
        if (
          seller.activePromotion &&
          !existingPromotionIds.has(seller.activePromotion.toString())
        ) {
          danglingIds.add(seller.activePromotion.toString());
        }
        for (const promo of seller.promotions || []) {
          if (
            promo.promotionId &&
            !existingPromotionIds.has(promo.promotionId.toString())
          ) {
            danglingIds.add(promo.promotionId.toString());
          }
        }
      }
    }

    const idsToClear = [
      ...expiredIds.map((id) => id.toString()),
      ...danglingIds,
    ];

    if (idsToClear.length === 0) {
      return { deactivatedPromotions: 0, revertedProducts: 0 };
    }

    const objectIds = idsToClear
      .filter((id) => mongoose.Types.ObjectId.isValid(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    // 3) Flag the promotion documents themselves as inactive
    if (expiredIds.length > 0) {
      await Promotion.updateMany(
        { _id: { $in: expiredIds } },
        { $set: { isActive: false } }
      );
    }

    // 4) Clear activePromotion on any seller offer that pointed to one of these
    const revertResult = await Product.updateMany(
      { "sellers.activePromotion": { $in: objectIds } },
      { $set: { "sellers.$[s].activePromotion": null } },
      { arrayFilters: [{ "s.activePromotion": { $in: objectIds } }] }
    );

    // 5) Mark the matching entries inside sellers[].promotions[] as inactive
    // (kept as history, but no longer treated as "on sale")
    await Product.updateMany(
      { "sellers.promotions.promotionId": { $in: objectIds } },
      { $set: { "sellers.$[].promotions.$[p].isActive": false } },
      { arrayFilters: [{ "p.promotionId": { $in: objectIds } }] }
    );

    return {
      deactivatedPromotions: expiredIds.length,
      revertedProducts: revertResult.modifiedCount || 0,
    };
  } catch (error) {
    console.error("Error cleaning up expired promotions:", error);
    return { deactivatedPromotions: 0, revertedProducts: 0, error };
  }
}

module.exports = { deactivateExpiredPromotions };
