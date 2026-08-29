import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  FaHome,
  FaUsers,
  FaStore,
  FaCog,
  FaSignOutAlt,
  FaUserCircle,
  FaBell,
  FaChartLine,
  FaUserShield,
  FaBars,
  FaTimes,
  FaBox,
  FaBoxes,
  FaGift,
  FaDollarSign,
  FaClipboardList,
  FaChevronDown,
  FaChevronRight,
  FaImages,
} from "react-icons/fa";
import { useSelector, useDispatch } from "react-redux";
import axios from "axios";
import { signoutSuccess } from "../redux/user/userSlice";
import { useTranslation } from "react-i18next";

// Admin sections
import AdminOverview from "../components/Admin/DashOverview";
import AdminUsers from "../components/Admin/DashUsers";
import AdminAnalytics from "../components/Admin/DashAnalytics";
import AdminSettings from "../components/Admin/DashSettings";
import AdminHomepage from "../components/Admin/DashHomepage";

// Store management sections (what sellers used to manage, now run by the admin)
import SellerOverview from "../components/Seller/DashOverview";
import SellerProducts from "../components/Seller/DashProducts";
import SellerNewProduct from "../components/Seller/DashNewProduct";
import SellerPromotion from "../components/Seller/DashPromotion";
import SellerOrders from "../components/Seller/DashOrders";
import SellerCustomers from "../components/Seller/DashCustomers";
import SellerSales from "../components/Seller/DashSales";
import SellerAnalytics from "../components/Seller/DashAnalytics";
import SellerSettings from "../components/Seller/DashSettings";

/**
 * Groups of navigation items. Each item's `tab` value is namespaced
 * (e.g. "admin-users", "seller-products") so tabs never collide.
 */
const NAV_GROUPS = [
  {
    key: "overview",
    label: "Overview",
    icon: FaHome,
    items: [{ tab: "overview", label: "Dashboard Home", icon: FaHome }],
  },
  {
    key: "admin",
    label: "Administration",
    icon: FaUserShield,
    items: [
      { tab: "admin-users", label: "Users", icon: FaUsers },
      { tab: "admin-homepage", label: "Homepage", icon: FaImages },
      { tab: "admin-analytics", label: "Platform Analytics", icon: FaChartLine },
      { tab: "admin-settings", label: "Admin Settings", icon: FaCog },
    ],
  },
  {
    key: "seller",
    label: "Store Management",
    icon: FaStore,
    items: [
      { tab: "seller-overview", label: "Store Overview", icon: FaChartLine },
      { tab: "seller-products", label: "Products", icon: FaBox },
      { tab: "seller-add-product", label: "Add Product", icon: FaBoxes },
      { tab: "seller-promotions", label: "Promotions", icon: FaGift },
      { tab: "seller-orders", label: "Orders", icon: FaClipboardList },
      { tab: "seller-customers", label: "Customers", icon: FaUsers },
      { tab: "seller-sales", label: "Sales", icon: FaDollarSign },
      { tab: "seller-analytics", label: "Store Analytics", icon: FaChartLine },
      { tab: "seller-settings", label: "Store Settings", icon: FaCog },
    ],
  },
];

const UnifiedDashboard = () => {
  const { t, i18n } = useTranslation();
  const currentUser = useSelector((state) => state.user.currentUser);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [openGroups, setOpenGroups] = useState({
    overview: true,
    admin: true,
    seller: false,
  });

  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    const tabFromUrl = urlParams.get("tab");
    setActiveTab(tabFromUrl || "overview");
  }, [location.search]);

  const signOut = async () => {
    try {
      await axios.post("http://localhost:8000/signout");
      dispatch(signoutSuccess());
      navigate("/");
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const changeLanguage = (lng) => i18n.changeLanguage(lng);
  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);
  const toggleGroup = (key) =>
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));

  const username = currentUser?.email?.split("@")[0] || "Admin";

  const renderContent = () => {
    switch (activeTab) {
      // Overview
      case "overview":
        return <AdminOverview />;

      // Admin
      case "admin-users":
        return <AdminUsers />;
      case "admin-homepage":
        return <AdminHomepage />;
      case "admin-analytics":
        return <AdminAnalytics />;
      case "admin-settings":
        return <AdminSettings />;

      // Seller
      case "seller-overview":
        return <SellerOverview />;
      case "seller-products":
        return <SellerProducts />;
      case "seller-add-product":
        return <SellerNewProduct />;
      case "seller-promotions":
        return <SellerPromotion />;
      case "seller-orders":
        return <SellerOrders />;
      case "seller-customers":
        return <SellerCustomers />;
      case "seller-sales":
        return <SellerSales />;
      case "seller-analytics":
        return <SellerAnalytics />;
      case "seller-settings":
        return <SellerSettings />;

      default:
        return <AdminOverview />;
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-100">
      {/* Sidebar */}
      <div
        className={`fixed top-0 left-0 h-full bg-gradient-to-b from-gray-900 to-gray-800 text-white flex flex-col p-0 shadow-xl z-20 transition-all duration-300 ease-in-out ${
          sidebarOpen ? "w-72" : "w-20"
        }`}
      >
        <div className="p-6 pb-4 border-b border-gray-700 flex items-center justify-between">
          {sidebarOpen ? (
            <div className="flex items-center space-x-3">
              <FaUserShield className="text-2xl text-gray-300" />
              <h1 className="text-lg font-bold leading-tight">
                Admin Dashboard
              </h1>
            </div>
          ) : (
            <div className="flex justify-center w-full">
              <FaUserShield className="text-2xl text-gray-300" />
            </div>
          )}
          <button
            onClick={toggleSidebar}
            className="text-gray-300 hover:text-white transition-colors"
          >
            {sidebarOpen ? <FaTimes /> : ""}
          </button>
        </div>

        <nav className="flex-1 p-3 overflow-y-auto">
          {NAV_GROUPS.map((group) => {
            const GroupIcon = group.icon;
            const isOverviewOnly = group.items.length === 1;
            return (
              <div key={group.key} className="mb-2">
                {!isOverviewOnly && (
                  <button
                    onClick={() => toggleGroup(group.key)}
                    className="flex items-center w-full px-3 py-2 text-xs uppercase tracking-wide text-gray-400 hover:text-white"
                  >
                    <GroupIcon className={`${sidebarOpen ? "mr-2" : "mx-auto"}`} />
                    {sidebarOpen && (
                      <>
                        <span className="flex-1 text-left">{group.label}</span>
                        {openGroups[group.key] ? (
                          <FaChevronDown />
                        ) : (
                          <FaChevronRight />
                        )}
                      </>
                    )}
                  </button>
                )}
                {(isOverviewOnly || openGroups[group.key]) && (
                  <ul className="space-y-1 mt-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <li key={item.tab}>
                          <Link
                            to={`/dashboard?tab=${item.tab}`}
                            className={`flex items-center px-4 py-2.5 rounded-lg text-sm ${
                              activeTab === item.tab
                                ? "bg-gray-700 text-white font-medium"
                                : "hover:bg-gray-700 hover:text-white text-gray-300"
                            } transition`}
                          >
                            <Icon
                              className={`${
                                sidebarOpen ? "mr-3" : "mx-auto"
                              } text-gray-300`}
                            />
                            {sidebarOpen && (
                              <span className="flex-1">{item.label}</span>
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-700">
          <button
            onClick={signOut}
            className="flex items-center w-full px-4 py-2 text-sm text-gray-300 hover:text-white rounded-lg hover:bg-gray-700 transition"
          >
            <FaSignOutAlt className={`${sidebarOpen ? "mr-3" : "mx-auto"}`} />
            {sidebarOpen && "Sign Out"}
          </button>
        </div>
      </div>

      {/* Main content */}
      <div
        className={`flex-1 flex flex-col transition-all duration-300 ease-in-out ${
          sidebarOpen ? "ml-72" : "ml-20"
        }`}
      >
        <header
          className="fixed top-0 right-0 bg-white shadow-sm z-10"
          style={{ left: sidebarOpen ? "18rem" : "5rem" }}
        >
          <div className="flex items-center justify-between px-6 py-4">
            {!sidebarOpen && (
              <button
                onClick={toggleSidebar}
                className="p-2 text-gray-500 hover:text-gray-700 rounded-full hover:bg-gray-100 mr-4"
              >
                <FaBars className="text-xl" />
              </button>
            )}
            <div className="flex-1" />
            <div className="flex items-center space-x-4">
              <div className="dropdown dropdown-end">
                <label
                  tabIndex={0}
                  className="btn btn-ghost btn-sm gap-1 normal-case"
                >
                  {i18n.language === "en" ? "EN" : "FR"}
                </label>
                <ul
                  tabIndex={0}
                  className="dropdown-content menu p-2 shadow bg-white rounded-box w-40 border border-gray-100 mt-2"
                >
                  <li>
                    <button onClick={() => changeLanguage("en")}>
                      English (US)
                    </button>
                  </li>
                  <li>
                    <button onClick={() => changeLanguage("fr")}>
                      Français
                    </button>
                  </li>
                </ul>
              </div>

              <button className="relative p-2 text-gray-500 hover:text-gray-700 rounded-full hover:bg-gray-100">
                <FaBell className="text-xl" />
                <span className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>

              <div className="flex items-center space-x-2">
                <div className="text-right hidden md:block">
                  <div className="font-medium text-gray-800">{username}</div>
                  <div className="text-xs text-gray-500">
                    {currentUser?.role}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                  <FaUserCircle className="text-2xl text-gray-700" />
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 mt-16 p-6 bg-gray-100 overflow-y-auto">
          {renderContent()}
        </main>
      </div>
    </div>
  );
};

export default UnifiedDashboard;
