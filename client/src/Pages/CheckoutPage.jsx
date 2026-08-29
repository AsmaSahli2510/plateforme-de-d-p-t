import React, { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate, Link } from "react-router-dom";
import {
  FaChevronLeft,
  FaChevronRight,
  FaMapMarkerAlt,
  FaMoneyBillWave,
} from "react-icons/fa";
import { IoMdCheckmarkCircleOutline } from "react-icons/io";
import { motion } from "framer-motion";
import axios from "axios";
import { toast } from "react-toastify";
import { clearCart } from "../redux/user/cartSlice";
import { useTranslation } from "react-i18next";

// Flat delivery fee (cash on delivery only, no other payment method).
const DELIVERY_FEE_TND = 8;

const CheckoutPage = () => {
  const { t } = useTranslation();
  const { currentUser } = useSelector((state) => state.user);
  const cartItems = useSelector((state) => state.cart?.items || []);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);
  const [prefillLoaded, setPrefillLoaded] = useState(!currentUser);
  const [activeStep, setActiveStep] = useState(1);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    phone: currentUser?.phoneNumber || "",
    email: currentUser?.email || "",
    street: "",
    apartment: "",
    city: "",
    postalCode: "",
    governorate: "",
    deliveryInstructions: "",
    deliveryMethod: "standard",
    paymentMethod: "cod",
    agreeTerms: false,
  });

  // Tunisian governorates
  const governorates = [
    "Ariana",
    "Béja",
    "Ben Arous",
    "Bizerte",
    "Gabès",
    "Gafsa",
    "Jendouba",
    "Kairouan",
    "Kasserine",
    "Kébili",
    "Kef",
    "Mahdia",
    "Manouba",
    "Médenine",
    "Monastir",
    "Nabeul",
    "Sfax",
    "Sidi Bouzid",
    "Siliana",
    "Sousse",
    "Tataouine",
    "Tozeur",
    "Tunis",
    "Zaghouan",
  ];

  // Calculate order totals
  const subtotal = cartItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  // Flat delivery fee, cash on delivery only.
  const shipping = DELIVERY_FEE_TND;
  const tax = subtotal * 0.19;
  const total = (subtotal + shipping + tax).toFixed(2);

  // Step validation
  const validateStep = (step) => {
    switch (step) {
      case 1:
        return (
          formData.firstName.trim() &&
          formData.lastName.trim() &&
          formData.phone.trim() &&
          formData.email.trim()
        );
      case 2:
        return (
          formData.street.trim() &&
          formData.city.trim() &&
          formData.governorate.trim()
        );
      case 3:
        return formData.deliveryMethod.trim();
      case 4:
        return formData.agreeTerms;
      default:
        return false;
    }
  };

  useEffect(() => {
    // Guests are allowed to check out without an account; we only redirect
    // away if the cart is empty.
    if (!orderPlaced && cartItems.length === 0) {
      navigate("/cart");
    }
  }, [cartItems, navigate, orderPlaced]);

  // Prefill personal + shipping info for logged-in buyers from their most
  // recent order (falls back to their profile if they've never ordered
  // before). Guests always start with a blank form.
  useEffect(() => {
    if (!currentUser) {
      setPrefillLoaded(true);
      return;
    }

    let cancelled = false;
    const loadPrefill = async () => {
      try {
        const { data } = await axios.get(
          `http://localhost:8000/api/orders/user/${currentUser.id}/last-checkout-info`
        );
        if (cancelled) return;
        const info = data.shippingInfo;
        setFormData((prev) => ({
          ...prev,
          firstName: info.firstName || prev.firstName,
          lastName: info.lastName || prev.lastName,
          phone: info.phone || prev.phone,
          email: info.email || prev.email,
          street: info.address?.street || prev.street,
          apartment: info.address?.apartment || prev.apartment,
          city: info.address?.city || prev.city,
          postalCode: info.address?.postalCode || prev.postalCode,
          governorate: info.address?.governorate || prev.governorate,
          deliveryInstructions:
            info.address?.deliveryInstructions || prev.deliveryInstructions,
          deliveryMethod: data.deliveryMethod || prev.deliveryMethod,
        }));
      } catch (error) {
        // No previous order (404) or a transient error — fall back to
        // whatever basic profile info we already have (email/phone), and
        // let the user fill in the rest.
        if (!cancelled) {
          setFormData((prev) => ({
            ...prev,
            firstName: currentUser.name?.split(" ")[0] || prev.firstName,
            lastName:
              currentUser.name?.split(" ").slice(1).join(" ") ||
              prev.lastName,
            email: currentUser.email || prev.email,
            phone: currentUser.phoneNumber || prev.phone,
          }));
        }
      } finally {
        if (!cancelled) setPrefillLoaded(true);
      }
    };

    loadPrefill();
    return () => {
      cancelled = true;
    };
  }, [currentUser]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const handleNextStep = () => {
    if (activeStep < 4) {
      setActiveStep(activeStep + 1);
    }
  };

  const handlePrevStep = () => {
    if (activeStep > 1) {
      setActiveStep(activeStep - 1);
    }
  };

  const handleSubmitOrder = async () => {
    if (!formData.agreeTerms) {
      toast.error(t("checkout.errors.agreeTerms"));
      return;
    }

    setLoading(true);
    try {
      const orderData = {
        // Guests check out with no account: userId is simply omitted, and
        // the server treats the order as a guest order.
        ...(currentUser ? { userId: currentUser.id } : {}),
        items: cartItems.map((item) => ({
          productId: item.productId._id,
          sellerId: item.sellerId._id,
          quantity: item.quantity,
          price: item.price,
          promotion: item.promotion ? item.promotion.promotionId._id : null,
        })),
        shippingInfo: {
          firstName: formData.firstName,
          lastName: formData.lastName,
          phone: formData.phone,
          email: formData.email,
          address: {
            street: formData.street,
            apartment: formData.apartment,
            city: formData.city,
            postalCode: formData.postalCode,
            governorate: formData.governorate,
            deliveryInstructions: formData.deliveryInstructions,
          },
        },
        deliveryMethod: formData.deliveryMethod,
        paymentMethod: "cod",
        subtotal,
        shipping,
        tax,
        total,
      };

      console.log("Submitting Order Data:", orderData); // Debug log

      const response = await axios.post(
        "http://localhost:8000/api/orders",
        orderData
      );

      toast.success(t("checkout.success.orderPlaced"), {
        position: "top-right",
        autoClose: 3000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });

      dispatch(clearCart());
      setOrderPlaced(true);
      setPlacedOrder(response.data.order);

      if (currentUser) {
        navigate(`/trackOrder/${response.data.order._id}`);
      }
      // Guests stay on this page and see the confirmation screen below —
      // they get an email confirmation but no order tracking/history access.
    } catch (error) {
      console.error(
        "Order submission error:",
        error.response?.data || error.message
      );
      toast.error(
        error.response?.data?.message || t("checkout.errors.submitError")
      );
      setLoading(false);
    }
  };

  // Guest confirmation screen: guests don't get a tracking page, just a
  // confirmation here and an email with the order details.
  if (orderPlaced && placedOrder && !currentUser) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="min-h-screen bg-gray-50 py-16 px-4 sm:px-6 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-xl shadow-sm border border-gray-100 p-8 text-center">
          <IoMdCheckmarkCircleOutline className="text-6xl text-green-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-800 mb-2">
            {t("checkout.success.orderPlaced")}
          </h1>
          <p className="text-gray-500 mb-1">
            Order #{placedOrder._id}
          </p>
          <p className="text-gray-500 mb-6">
            We've sent the details to {formData.email}. Since you checked
            out as a guest, you won't be able to track this order online —
            keep an eye on your inbox.
          </p>
          <Link to="/" className="btn btn-primary">
            Continue shopping
          </Link>
        </div>
      </motion.div>
    );
  }

  if (!prefillLoaded) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <span className="loading loading-spinner loading-lg text-purple-600"></span>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8 text-center">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-2">
            {t("checkout.title")}
          </h1>
          <p className="text-gray-500">{t("checkout.subtitle")}</p>
        </div>

        <div className="mb-8">
          <div className="flex justify-between relative">
            <div className="absolute top-1/2 left-0 right-0 h-1 bg-gray-200 -translate-y-1/2 z-0"></div>
            <div
              className="absolute top-1/2 left-0 h-1 bg-purple-600 -translate-y-1/2 z-0 transition-all duration-300"
              style={{ width: `${(activeStep - 1) * 33.33}%` }}></div>

            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                className="relative z-10 flex flex-col items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center mb-2 ${
                    activeStep >= step
                      ? "bg-purple-600 text-white"
                      : "bg-gray-200 text-gray-600"
                  }`}>
                  {step}
                </div>
                <span
                  className={`text-xs font-medium ${
                    activeStep >= step ? "text-purple-600" : "text-gray-500"
                  }`}>
                  {t(`checkout.steps.step${step}`)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            {activeStep === 1 && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
                <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                  <IoMdCheckmarkCircleOutline className="text-purple-600" />
                  {t("checkout.personalInfo.title")}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="firstName"
                      className="block text-sm font-medium text-gray-700 mb-1">
                      {t("checkout.personalInfo.firstName")} *
                    </label>
                    <input
                      type="text"
                      id="firstName"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                      required
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="lastName"
                      className="block text-sm font-medium text-gray-700 mb-1">
                      {t("checkout.personalInfo.lastName")} *
                    </label>
                    <input
                      type="text"
                      id="lastName"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                      required
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="phone"
                      className="block text-sm font-medium text-gray-700 mb-1">
                      {t("checkout.personalInfo.phone")} *
                    </label>
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                      required
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="email"
                      className="block text-sm font-medium text-gray-700 mb-1">
                      {t("checkout.personalInfo.email")} *
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                      required
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {activeStep === 2 && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
                <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                  <FaMapMarkerAlt className="text-purple-600" />
                  {t("checkout.shippingAddress.title")}
                </h2>

                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label
                      htmlFor="street"
                      className="block text-sm font-medium text-gray-700 mb-1">
                      {t("checkout.shippingAddress.street")} *
                    </label>
                    <input
                      type="text"
                      id="street"
                      name="street"
                      value={formData.street}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                      required
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="apartment"
                      className="block text-sm font-medium text-gray-700 mb-1">
                      {t("checkout.shippingAddress.apartment")}
                    </label>
                    <input
                      type="text"
                      id="apartment"
                      name="apartment"
                      value={formData.apartment}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="city"
                        className="block text-sm font-medium text-gray-700 mb-1">
                        {t("checkout.shippingAddress.city")} *
                      </label>
                      <input
                        type="text"
                        id="city"
                        name="city"
                        value={formData.city}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                        required
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="postalCode"
                        className="block text-sm font-medium text-gray-700 mb-1">
                        {t("checkout.shippingAddress.postalCode")}
                      </label>
                      <input
                        type="text"
                        id="postalCode"
                        name="postalCode"
                        value={formData.postalCode}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="governorate"
                      className="block text-sm font-medium text-gray-700 mb-1">
                      {t("checkout.shippingAddress.governorate")} *
                    </label>
                    <select
                      id="governorate"
                      name="governorate"
                      value={formData.governorate}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                      required>
                      <option value="">
                        {t("checkout.shippingAddress.selectGovernorate")}
                      </option>
                      {governorates.map((gov) => (
                        <option key={gov} value={gov}>
                          {gov}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="deliveryInstructions"
                      className="block text-sm font-medium text-gray-700 mb-1">
                      {t("checkout.shippingAddress.deliveryInstructions")}
                    </label>
                    <textarea
                      id="deliveryInstructions"
                      name="deliveryInstructions"
                      value={formData.deliveryInstructions}
                      onChange={handleInputChange}
                      rows="2"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"></textarea>
                  </div>
                </div>
              </motion.div>
            )}

            {activeStep === 3 && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
                <h2 className="text-xl font-bold text-gray-800 mb-6">
                  {t("checkout.deliveryMethod.title")}
                </h2>

                <div className="space-y-4">
                  <label className="flex items-start p-4 border border-purple-500 bg-purple-50 rounded-lg">
                    <input
                      type="radio"
                      name="deliveryMethod"
                      value="standard"
                      checked
                      readOnly
                      className="mt-0.5 mr-3 text-purple-600 focus:ring-purple-500"
                    />
                    <div className="flex-1">
                      <div className="flex justify-between">
                        <span className="font-medium">
                          {t("checkout.deliveryMethod.standard")}
                        </span>
                        <span className="font-bold">
                          {DELIVERY_FEE_TND} TND
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 mt-1">
                        {t("checkout.deliveryMethod.standardDescription")}
                      </p>
                    </div>
                  </label>
                </div>
              </motion.div>
            )}

            {activeStep === 4 && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
                <h2 className="text-xl font-bold text-gray-800 mb-6">
                  {t("checkout.paymentMethod.title")}
                </h2>

                <div className="space-y-4">
                  <label className="flex items-start p-4 border border-purple-500 bg-purple-50 rounded-lg">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="cod"
                      checked
                      readOnly
                      className="mt-0.5 mr-3 text-purple-600 focus:ring-purple-500"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <FaMoneyBillWave className="text-green-600 text-xl" />
                        <span className="font-medium">
                          {t("checkout.paymentMethod.cod")}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 mt-1 ml-8">
                        {t("checkout.paymentMethod.codDescription")}
                      </p>
                    </div>
                  </label>

                  <div className="mt-6">
                    <label className="flex items-start">
                      <input
                        type="checkbox"
                        name="agreeTerms"
                        checked={formData.agreeTerms}
                        onChange={handleInputChange}
                        className="mt-0.5 mr-3 text-purple-600 rounded focus:ring-purple-500"
                      />
                      <span className="text-sm text-gray-700">
                        {t("checkout.termsAgreement.part1")}{" "}
                        <a
                          href="/terms"
                          className="text-purple-600 hover:underline">
                          {t("checkout.termsAgreement.terms")}
                        </a>{" "}
                        {t("checkout.termsAgreement.and")}{" "}
                        <a
                          href="/privacy"
                          className="text-purple-600 hover:underline">
                          {t("checkout.termsAgreement.privacyPolicy")}
                        </a>
                      </span>
                    </label>
                  </div>
                </div>
              </motion.div>
            )}

            <div className="flex justify-between mt-6">
              {activeStep > 1 ? (
                <button
                  onClick={handlePrevStep}
                  className="btn btn-outline btn-primary">
                  <FaChevronLeft className="mr-1" />
                  {t("checkout.buttons.back")}
                </button>
              ) : (
                <Link to="/cart" className="btn btn-outline btn-primary">
                  <FaChevronLeft className="mr-1" />
                  {t("checkout.buttons.backToCart")}
                </Link>
              )}

              {activeStep < 4 ? (
                <button
                  onClick={handleNextStep}
                  disabled={!validateStep(activeStep)}
                  className="btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed">
                  {t("checkout.buttons.continue")}
                  <FaChevronRight className="ml-1" />
                </button>
              ) : (
                <button
                  onClick={handleSubmitOrder}
                  disabled={loading || !formData.agreeTerms}
                  className="btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed">
                  {loading ? (
                    <span className="loading loading-spinner"></span>
                  ) : (
                    <>
                      {t("checkout.buttons.placeOrder")}
                      <IoMdCheckmarkCircleOutline className="ml-1 text-lg" />
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 sticky top-4">
              <h2 className="text-xl font-bold text-gray-800 mb-6 pb-4 border-b border-gray-100">
                {t("checkout.orderSummary.title")}
              </h2>

              <div className="mb-6 space-y-4 max-h-64 overflow-y-auto">
                {cartItems.map((item) => (
                  <div key={item._id} className="flex gap-3">
                    <div className="w-16 h-16 flex-shrink-0 rounded-md overflow-hidden border border-gray-200">
                      <img
                        src={
                          item.productId.images?.[0]?.url ||
                          "https://via.placeholder.com/150"
                        }
                        alt={item.productId.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-sm font-medium text-gray-800 line-clamp-2">
                        {item.productId.name}
                      </h3>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {t("checkout.orderSummary.quantity")}: {item.quantity}
                      </p>
                      <p className="text-sm font-bold mt-1">
                        {(item.price * item.quantity).toFixed(2)} TND
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-3 border-t border-gray-100 pt-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">
                    {t("checkout.orderSummary.subtotal")}
                  </span>
                  <span className="font-medium">{subtotal.toFixed(2)} TND</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">
                    {t("checkout.orderSummary.shipping")}
                  </span>
                  <span className="font-medium">
                    {shipping === 0 ? (
                      <span className="text-green-600">
                        {t("checkout.orderSummary.free")}
                      </span>
                    ) : (
                      `${shipping.toFixed(2)} TND`
                    )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">
                    {t("checkout.orderSummary.tax")}
                  </span>
                  <span className="font-medium">{tax.toFixed(2)} TND</span>
                </div>
                <div className="flex justify-between text-lg font-bold border-t border-gray-100 pt-3">
                  <span>{t("checkout.orderSummary.total")}</span>
                  <span className="text-purple-600">{total} TND</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default CheckoutPage;
