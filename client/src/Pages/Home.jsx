import React from "react";
import {
  FaFacebook,
  FaTwitter,
  FaInstagram,
  FaLinkedin,
  FaYoutube,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import FeaturedProducts from "../components/Featuredproducts";
import HomeBanners from "../components/Home/HomeBanners";
import HomeCategories from "../components/Home/HomeCategories";

export const Home = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handlePromotionClick = (category, group = null) => {
    const params = new URLSearchParams();
    params.append("category", category);
    if (group) params.append("group", group);
    navigate(`/products?${params.toString()}`);
  };

  return (
    <div className="bg-gray-50">
      {/* 5-slot promotional banner grid (admin-managed via Dashboard > Homepage) */}
      <HomeBanners />

      {/* "Achetez par catégorie" row (admin-managed via Dashboard > Homepage) */}
      <HomeCategories />

      {/* Featured Products and Flash Sale */}
      <FeaturedProducts />

      {/* Footer */}
      <footer className="bg-gray-900 text-white pt-12 pb-6">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
            <div>
              <h3 className="text-xl font-bold mb-4">
                {t("home.footer.companyName")}
              </h3>
              <p className="text-gray-400 mb-4">
                {t("home.footer.description")}
              </p>
              <div className="flex space-x-4">
                <a
                  href="#"
                  className="text-gray-400 hover:text-white transition-colors">
                  <FaFacebook className="text-xl" />
                </a>
                <a
                  href="#"
                  className="text-gray-400 hover:text-white transition-colors">
                  <FaTwitter className="text-xl" />
                </a>
                <a
                  href="#"
                  className="text-gray-400 hover:text-white transition-colors">
                  <FaInstagram className="text-xl" />
                </a>
                <a
                  href="#"
                  className="text-gray-400 hover:text-white transition-colors">
                  <FaLinkedin className="text-xl" />
                </a>
                <a
                  href="#"
                  className="text-gray-400 hover:text-white transition-colors">
                  <FaYoutube className="text-xl" />
                </a>
              </div>
            </div>
            <div>
              <h4 className="font-bold text-lg mb-4">
                {t("home.footer.sections.shop")}
              </h4>
              <ul className="space-y-2">
                <li>
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      handlePromotionClick("Computers & IT", "Laptops");
                    }}
                    className="text-gray-400 hover:text-white transition-colors">
                    {t("home.footer.shopLinks.laptops")}
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      handlePromotionClick(
                        "Phones & Smartwatches",
                        "Smartphones"
                      );
                    }}
                    className="text-gray-400 hover:text-white transition-colors">
                    {t("home.footer.shopLinks.smartphones")}
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      handlePromotionClick("Computers & IT");
                    }}
                    className="text-gray-400 hover:text-white transition-colors">
                    {t("home.footer.shopLinks.tablets")}
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      handlePromotionClick(
                        "Phones & Smartwatches",
                        "Accessories"
                      );
                    }}
                    className="text-gray-400 hover:text-white transition-colors">
                    {t("home.footer.shopLinks.accessories")}
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      handlePromotionClick("Gaming");
                    }}
                    className="text-gray-400 hover:text-white transition-colors">
                    {t("home.footer.shopLinks.gaming")}
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-lg mb-4">
                {t("home.footer.sections.customerService")}
              </h4>
              <ul className="space-y-2">
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-white transition-colors">
                    {t("home.footer.customerServiceLinks.contactUs")}
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-white transition-colors">
                    {t("home.footer.customerServiceLinks.faqs")}
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-white transition-colors">
                    {t("home.footer.customerServiceLinks.shippingPolicy")}
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-white transition-colors">
                    {t("home.footer.customerServiceLinks.returnsRefunds")}
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-white transition-colors">
                    {t("home.footer.customerServiceLinks.trackOrder")}
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-lg mb-4">
                {t("home.footer.sections.aboutUs")}
              </h4>
              <ul className="space-y-2">
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-white transition-colors">
                    {t("home.footer.aboutUsLinks.ourStory")}
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-white transition-colors">
                    {t("home.footer.aboutUsLinks.careers")}
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-white transition-colors">
                    {t("home.footer.aboutUsLinks.privacyPolicy")}
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-white transition-colors">
                    {t("home.footer.aboutUsLinks.termsOfService")}
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-white transition-colors">
                    {t("home.footer.aboutUsLinks.blog")}
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-6 flex flex-col md:flex-row justify-between items-center">
            <p className="text-gray-400 mb-4 md:mb-0">
              {t("home.footer.copyright")}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};
