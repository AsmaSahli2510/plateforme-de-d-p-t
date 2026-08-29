import { Navigate, Route, Routes } from "react-router-dom";
import { BrowserRouter } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "./App.css";
import { Home } from "./Pages/Home";
import Header from "./components/Header";
import SignIn from "./Pages/SignIn";
import AuthentificationRoute from "./components/AuthentificationRoute";
import SignUp from "./Pages/SignUp";
import ForgotPassword from "./components/ForgotPassword ";
import ResetPassword from "./components/ResetPassword";
import SetPassword from "./Pages/SetPassword";
import UnifiedDashboard from "./Pages/UnifiedDashboard";
import PrivateRoute from "./components/PrivateRoute";
import ProductCategoryPage from "./Pages/ProductCategoryPage";
import SellerProductsPage from "./Pages/SellerProductsPage";
import WishlistPage from "./Pages/WishlistPage";
import CartPage from "./Pages/CartPage";
import ProductDetailsPage from "./Pages/ProductDetailsPage";
import CheckoutPage from "./Pages/CheckoutPage";
import OrderTrakingPage from "./Pages/OrderTrakingPage";
import ProfilePage from "./Pages/ProfilePage";
import SearchPage from "./Pages/SearchPage";
import PageNotFound from "./Pages/PageNotFound";

function App() {
  return (
    <BrowserRouter>
      <Header />

      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
      />
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<Navigate to="/homePage" />} />
        <Route path="/homePage" element={<Home />} />
        <Route path="/products" element={<ProductCategoryPage />} />
        <Route path="/wishlist" element={<WishlistPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route
          path="/sellers/:sellerId/products"
          element={<SellerProductsPage />}
        />
        <Route path="/products/:id" element={<ProductDetailsPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/Search" element={<SearchPage />} />

        {/* Protected routes for buyers */}
        <Route element={<PrivateRoute allowedRoles={["buyer"]} />}>
          <Route path="/trackOrder/:id" element={<OrderTrakingPage />} />
          <Route path="/Profile" element={<ProfilePage />} />
        </Route>

        {/* Authentication routes (only for non-logged in users) */}
        <Route element={<AuthentificationRoute />}>
          <Route path="/login" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/set-password" element={<SetPassword />} />
        </Route>

        {/* Single unified dashboard for seller / delivery / admin roles */}
        <Route
          element={<PrivateRoute allowedRoles={["seller", "delivery", "admin"]} />}
        >
          <Route path="/dashboard" element={<UnifiedDashboard />} />
          {/* Legacy links redirect to the unified dashboard */}
          <Route path="/seller-dashboard" element={<Navigate to="/dashboard" replace />} />
          <Route path="/delivery-dashboard" element={<Navigate to="/dashboard" replace />} />
          <Route path="/admin-dashboard" element={<Navigate to="/dashboard" replace />} />
        </Route>

        {/* Fallback for unknown routes */}
        <Route path="*" element={<PageNotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
