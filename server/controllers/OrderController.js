const mongoose = require("mongoose");
const Order = require("../models/Order");
const Product = require("../models/Product");
const Cart = require("../models/Cart");
const { User } = require("../models/User");
const { sendOrderConfirmationEmail } = require("../services/emailService");

// Create a new order
const createOrder = async (req, res) => {
  try {
    const {
      userId,
      items,
      shippingInfo,
      deliveryMethod,
      paymentMethod,
      subtotal,
      shipping,
      tax,
      total,
      paymentResult,
    } = req.body;

    // Validate input
    if (!items || !items.length || !shippingInfo || !paymentMethod) {
      return res.status(400).json({ message: "Missing required fields" });
    }
    // A logged-in user checks out with a userId; a guest checks out with
    // just their shippingInfo (name/email/phone) and no account.
    const isGuestOrder = !userId;

    // Validate product availability and stock
    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(404).json({
          message: `Product with ID ${item.productId} not found`,
        });
      }

      const sellerData = product.sellers.find(
        (seller) => seller.sellerId.toString() === item.sellerId.toString()
      );
      if (!sellerData) {
        return res.status(400).json({
          message: `Seller with ID ${item.sellerId} not associated with product ${product.name}`,
        });
      }

      if (sellerData.stock < item.quantity) {
        return res.status(400).json({
          message: `Insufficient stock for product: ${product.name}`,
        });
      }
    }

    // Validate user (only applies to logged-in buyers, not guests)
    let user = null;
    if (!isGuestOrder) {
      user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
    }

    // Group items by seller for suborders
    const suborders = [];
    const sellerMap = new Map();

    for (const item of items) {
      const sellerId = item.sellerId.toString();
      if (!sellerMap.has(sellerId)) {
        sellerMap.set(sellerId, {
          sellerId: item.sellerId,
          items: [],
          subtotal: 0,
          status: "pending",
        });
      }
      const suborder = sellerMap.get(sellerId);
      suborder.items.push(item);
      suborder.subtotal += item.price * item.quantity;
    }

    sellerMap.forEach((suborder) => suborders.push(suborder));

    // All orders are cash-on-delivery; payment is collected on delivery.
    const paymentStatus = "pending";

    // Create the order
    const order = new Order({
      userId: isGuestOrder ? null : userId,
      isGuestOrder,
      items,
      suborders,
      shippingInfo,
      deliveryMethod,
      paymentMethod: "cod",
      subtotal,
      shipping,
      tax,
      total,
      paymentStatus,
    });

    // Save the order
    const savedOrder = await order.save();

    // Update product stock
    for (const item of items) {
      const updateResult = await Product.findOneAndUpdate(
        { _id: item.productId, "sellers.sellerId": item.sellerId },
        { $inc: { "sellers.$.stock": -item.quantity } },
        { new: true }
      );

      if (!updateResult) {
        await Order.deleteOne({ _id: savedOrder._id });
        return res.status(500).json({
          message: `Failed to update stock for product ID ${item.productId}`,
        });
      }
    }

    // Remove ordered items from the user's cart (guests have no server cart)
    if (!isGuestOrder) {
      const cart = await Cart.findOne({ userId });
      if (cart) {
        cart.items = cart.items.filter(
          (cartItem) =>
            !items.some(
              (orderItem) =>
                orderItem.productId.toString() ===
                  cartItem.productId.toString() &&
                orderItem.sellerId.toString() === cartItem.sellerId.toString()
            )
        );

        if (cart.items.length === 0) {
          await Cart.deleteOne({ userId });
        } else {
          await cart.save();
        }
      }
    }

    // Populate the saved order
    const populatedOrder = await Order.findById(savedOrder._id)
      .populate({
        path: "userId",
        select: "name email",
      })
      .populate({
        path: "items.productId",
        select: "name images",
      })
      .populate({
        path: "items.sellerId",
        select: "name email",
      })
      .populate({
        path: "suborders.sellerId",
        select: "name email",
      });

    // Send order confirmation email (async) — to the account email for
    // buyers, or to the email they typed at checkout for guests.
    const confirmationEmail = isGuestOrder
      ? shippingInfo.email
      : user.email;
    const confirmationRecipient = isGuestOrder
      ? { name: `${shippingInfo.firstName} ${shippingInfo.lastName}` }
      : user;
    sendOrderConfirmationEmail(
      confirmationEmail,
      populatedOrder,
      confirmationRecipient
    ).catch((err) =>
      console.error("Error sending confirmation email:", err)
    );

    res.status(201).json({
      message: "Order created successfully",
      order: populatedOrder,
    });
  } catch (error) {
    console.error("Error creating order:", error);
    res.status(500).json({
      message: "Failed to create order",
      error: error.message,
    });
  }
};

// Other controller functions remain unchanged
const getSellerSuborders = async (req, res) => {
  try {
    const { sellerId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(sellerId)) {
      return res.status(400).json({ message: "Invalid sellerId" });
    }

    const sellerObjectId = new mongoose.Types.ObjectId(sellerId);

    const orders = await Order.find({ "suborders.sellerId": sellerObjectId })
      .populate({
        path: "userId",
        select: "name email",
      })
      .populate({
        path: "suborders.items.productId",
        select: "name images",
      })
      .populate({
        path: "suborders.sellerId",
        select: "name email",
      })
      .lean();

    const sellerSuborders = orders.flatMap((order) =>
      order.suborders
        .filter((suborder) => suborder.sellerId._id.toString() === sellerId)
        .map((suborder) => ({
          orderId: order._id,
          suborderId: suborder._id,
          buyer: order.userId
            ? {
                userId: order.userId._id,
                name: order.userId.name,
                email: order.userId.email,
              }
            : {
                userId: null,
                name: `${order.shippingInfo?.firstName || ""} ${
                  order.shippingInfo?.lastName || ""
                }`.trim(),
                email: order.shippingInfo?.email,
                isGuest: true,
              },
          shippingInfo: order.shippingInfo,
          deliveryMethod: order.deliveryMethod,
          paymentMethod: order.paymentMethod,
          orderStatus: order.status,
          paymentStatus: order.paymentStatus,
          suborder: {
            sellerId: suborder.sellerId,
            items: suborder.items,
            subtotal: suborder.subtotal,
            status: suborder.status,
          },
          createdAt: order.createdAt,
          updatedAt: order.updatedAt,
        }))
    );

    if (!sellerSuborders.length) {
      return res
        .status(404)
        .json({ message: "No suborders found for this seller" });
    }

    res.status(200).json({
      message: "Suborders retrieved successfully",
      suborders: sellerSuborders,
    });
  } catch (error) {
    console.error("Error fetching seller suborders:", error);
    res.status(500).json({
      message: "Failed to fetch suborders",
      error: error.message,
    });
  }
};

const getOrderById = async (req, res) => {
  try {
    const { orderId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ message: "Invalid orderId" });
    }

    const order = await Order.findById(orderId)
      .populate({
        path: "userId",
        select: "name email",
      })
      .populate({
        path: "items.productId",
        select: "name images price description",
      })
      .populate({
        path: "items.sellerId",
        select: "name email",
      })
      .populate({
        path: "items.promotion",
        select: "name discount",
      })
      .populate({
        path: "suborders.sellerId",
        select: "name email shopName",
      })
      .populate({
        path: "suborders.items.productId",
        select: "name images price description",
      });

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.status(200).json({
      message: "Order retrieved successfully",
      order,
    });
  } catch (error) {
    console.error("Error retrieving order:", error);
    res.status(500).json({
      message: "Failed to retrieve order",
      error: error.message,
    });
  }
};

// Get the most recent order's shipping/checkout info for a user, to prefill checkout
const getLastCheckoutInfo = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "Invalid userId" });
    }

    const lastOrder = await Order.findOne({ userId })
      .sort({ createdAt: -1 })
      .select("shippingInfo deliveryMethod");

    if (!lastOrder) {
      return res.status(404).json({ message: "No previous orders found" });
    }

    res.status(200).json({
      shippingInfo: lastOrder.shippingInfo,
      deliveryMethod: lastOrder.deliveryMethod,
    });
  } catch (error) {
    console.error("Error retrieving last checkout info:", error);
    res.status(500).json({
      message: "Failed to retrieve last checkout info",
      error: error.message,
    });
  }
};

const getUserOrders = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "Invalid userId" });
    }

    const orders = await Order.find({ userId })
      .populate({
        path: "userId",
        select: "name email",
      })
      .populate({
        path: "items.productId",
        select: "name images price description",
      })
      .populate({
        path: "items.sellerId",
        select: "name email",
      })
      .populate({
        path: "items.promotion",
        select: "name discount",
      })
      .populate({
        path: "suborders.sellerId",
        select: "name email",
      })
      .populate({
        path: "suborders.items.productId",
        select: "name images price description",
      })
      .sort({ createdAt: -1 });

    if (!orders || orders.length === 0) {
      return res.status(404).json({ message: "No orders found for this user" });
    }

    res.status(200).json({
      message: "Orders retrieved successfully",
      orders,
    });
  } catch (error) {
    console.error("Error retrieving user orders:", error);
    res.status(500).json({
      message: "Failed to retrieve orders",
      error: error.message,
    });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    const { orderId, suborderId, status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ message: "Invalid orderId" });
    }
    if (!mongoose.Types.ObjectId.isValid(suborderId)) {
      return res.status(400).json({ message: "Invalid suborderId" });
    }
    if (
      !["pending", "processing", "shipped", "delivered", "cancelled"].includes(
        status
      )
    ) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    const suborder = order.suborders.find(
      (sub) => sub._id.toString() === suborderId
    );
    if (!suborder) {
      return res.status(404).json({ message: "Suborder not found" });
    }

    suborder.status = status;
    suborder.statusUpdatedAt = Date.now();

    if (order.suborders.length === 1) {
      order.status = status;
      if (status === "delivered") {
        // Cash-on-delivery orders are marked paid once delivered.
        order.paymentStatus = "paid";
      }
    } else {
      const suborderStatuses = order.suborders.map((sub) => sub.status);
      const hasProcessing = suborderStatuses.includes("processing");
      const hasShipped = suborderStatuses.includes("shipped");
      const hasDelivered = suborderStatuses.includes("delivered");
      const allCancelled = suborderStatuses.every(
        (status) => status === "cancelled"
      );
      const allDelivered = suborderStatuses.every(
        (status) => status === "delivered"
      );

      if (hasProcessing) {
        order.status = "processing";
      } else if (allDelivered) {
        order.status = "delivered";
        // Cash-on-delivery orders are marked paid once delivered.
        order.paymentStatus = "paid";
      } else if (allCancelled) {
        order.status = "cancelled";
      } else if (
        hasShipped ||
        (hasDelivered &&
          suborderStatuses.some((status) => status !== "delivered"))
      ) {
        order.status = "shipped";
      } else {
        order.status = "processing";
      }
    }

    order.statusUpdatedAt = Date.now();

    await order.save();

    const populatedOrder = await Order.findById(orderId)
      .populate({
        path: "userId",
        select: "name email",
      })
      .populate({
        path: "items.productId",
        select: "name images price description",
      })
      .populate({
        path: "items.sellerId",
        select: "name email",
      })
      .populate({
        path: "items.promotion",
        select: "name discount",
      })
      .populate({
        path: "suborders.sellerId",
        select: "name email",
      })
      .populate({
        path: "suborders.items.productId",
        select: "name images price description",
      });

    res.status(200).json({
      message: "Order and suborder status updated successfully",
      order: populatedOrder,
    });
  } catch (error) {
    console.error("Error updating order status:", error);
    res.status(500).json({
      message: "Failed to update order status",
      error: error.message,
    });
  }
};

const getSellerStats = async (req, res) => {
  try {
    const { sellerId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(sellerId)) {
      return res.status(400).json({ message: "Invalid sellerId" });
    }

    const sellerObjectId = new mongoose.Types.ObjectId(sellerId);

    const orders = await Order.find({
      "suborders.sellerId": sellerObjectId,
    }).lean();

    const stats = {
      totalOrders: 0,
      pending: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
    };

    orders.forEach((order) => {
      const sellerSuborders = order.suborders.filter(
        (suborder) => suborder.sellerId.toString() === sellerId
      );
      stats.totalOrders += sellerSuborders.length;

      sellerSuborders.forEach((suborder) => {
        if (suborder.status === "pending") stats.pending += 1;
        else if (suborder.status === "processing") stats.processing += 1;
        else if (suborder.status === "shipped") stats.shipped += 1;
        else if (suborder.status === "delivered") stats.delivered += 1;
      });
    });

    res.status(200).json({
      message: "Stats retrieved successfully",
      stats,
    });
  } catch (error) {
    console.error("Error fetching seller stats:", error);
    res.status(500).json({
      message: "Failed to fetch stats",
      error: error.message,
    });
  }
};
const deleteOrder = async (req, res) => {
  try {
    const { orderId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ message: "Invalid orderId" });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // Check if order can be deleted (e.g., only allow deletion for pending orders)
    if (order.status !== "pending") {
      return res.status(400).json({
        message: "Cannot delete order that is not in pending status",
      });
    }

    // Restore product stock
    for (const item of order.items) {
      const updateResult = await Product.findOneAndUpdate(
        { _id: item.productId, "sellers.sellerId": item.sellerId },
        { $inc: { "sellers.$.stock": item.quantity } },
        { new: true }
      );

      if (!updateResult) {
        return res.status(500).json({
          message: `Failed to restore stock for product ID ${item.productId}`,
        });
      }
    }

    // Delete the order
    await Order.deleteOne({ _id: orderId });

    res.status(200).json({
      message: "Order deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting order:", error);
    res.status(500).json({
      message: "Failed to delete order",
      error: error.message,
    });
  }
};

module.exports = {
  createOrder,
  getOrderById,
  getUserOrders,
  getLastCheckoutInfo,
  updateOrderStatus,
  getSellerSuborders,
  getSellerStats,
  deleteOrder,
};
