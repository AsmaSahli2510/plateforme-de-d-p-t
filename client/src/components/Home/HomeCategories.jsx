import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useTranslation } from "react-i18next";

const API_URL = "http://localhost:8000/api/homepage";

/**
 * "Achetez par catégorie" row: a horizontal list of category cards
 * (rounded image + name below). Which categories appear here, in which
 * order, and with which image is fully controlled by the admin via the
 * "Homepage" section of the dashboard — this component just renders
 * whatever it's given.
 */
const HomeCategories = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const res = await axios.get(API_URL);
        const list = (res.data?.config?.featuredCategories || [])
          .filter((fc) => fc.category)
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        setCategories(list);
      } catch (error) {
        console.error("Error fetching homepage categories:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchConfig();
  }, []);

  if (loading || categories.length === 0) return null;

  const handleClick = (categoryName) => {
    navigate(`/products?category=${encodeURIComponent(categoryName)}`);
  };

  return (
    <section className="container mx-auto px-4 py-10">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">
        {t("home.categories.title", "Achetez par catégorie")}
      </h2>
      <div className="flex gap-6 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-gray-300">
        {categories.map((fc) => (
          <button
            key={fc.category._id}
            type="button"
            onClick={() => handleClick(fc.category.name)}
            className="flex-shrink-0 w-36 md:w-44 flex flex-col items-center gap-3 group"
          >
            <div className="w-full aspect-square rounded-2xl overflow-hidden bg-gray-100 border border-gray-200 group-hover:shadow-lg transition-shadow">
              {fc.image?.url ? (
                <img
                  src={fc.image.url}
                  alt={fc.category.name}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">
                  {fc.category.name}
                </div>
              )}
            </div>
            <span className="text-sm font-medium text-gray-700 text-center">
              {fc.category.name}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
};

export default HomeCategories;
