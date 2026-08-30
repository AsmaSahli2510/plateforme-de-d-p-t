import React, { useState, useEffect, useRef } from "react";
import { FaBars } from "react-icons/fa";
import { useNavigate } from "react-router-dom";

const AllCategories = () => {
  const [categories, setCategories] = useState([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [hoveredCategory, setHoveredCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchCategories = async () => {
      setLoading(true);
      try {
        const response = await fetch("http://localhost:8000/api/categories");
        if (!response.ok) {
          throw new Error("Failed to fetch categories");
        }
        const data = await response.json();
        setCategories(data.categories || data);
      } catch (error) {
        console.error("Error fetching categories:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchCategories();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleCategoryClick = (categoryName) => {
    setIsDropdownOpen(false);
    navigate(`/products?category=${encodeURIComponent(categoryName)}`); // Encode categoryName
  };

  const handleGroupClick = (categoryName, groupName) => {
    setIsDropdownOpen(false);
    navigate(
      `/products?category=${encodeURIComponent(
        categoryName
      )}&group=${encodeURIComponent(groupName)}` // Encode both
    );
  };

  const handleItemClick = (categoryName, groupName, itemName) => {
    setIsDropdownOpen(false);
    navigate(
      `/products?category=${encodeURIComponent(
        categoryName
      )}&group=${encodeURIComponent(groupName)}&item=${encodeURIComponent(
        itemName
      )}` // Encode all
    );
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        className="flex items-center gap-2 px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg text-sm font-medium transition-all"
        aria-expanded={isDropdownOpen}
        disabled={loading}>
        <FaBars className="text-lg" />
        <span>{loading ? "Loading..." : "Categories"}</span>
      </button>

      {isDropdownOpen && !loading && (
        <div
          className="absolute left-0 top-full mt-1 z-50 flex items-start"
          onMouseLeave={() => setHoveredCategory(null)}
        >
          <div className="bg-white shadow-lg rounded-lg w-48 border border-gray-200 max-h-[70vh] overflow-y-auto transition-opacity duration-300 ease-in-out">
            <ul className="p-2 text-sm">
              {categories.map((category, index) => (
                <li key={index} className="cursor-pointer">
                  <button
                    onMouseEnter={() => setHoveredCategory(index)}
                    onClick={() => handleCategoryClick(category.name)}
                    className={`block w-full text-left px-3 py-2 rounded transition-all ${
                      hoveredCategory === index
                        ? "bg-gray-100"
                        : "hover:bg-gray-100"
                    }`}>
                    {category.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Flyout panel: anchored to the whole dropdown box (not to the
              individual hovered row), so it always opens at the same,
              predictable spot regardless of which category — including
              ones near the end of the list — is being hovered. Capped
              height/width keep it fully on-screen instead of running off
              the bottom or the right edge of the viewport. */}
          {hoveredCategory !== null && categories[hoveredCategory] && (
            <div
              onMouseEnter={() => setHoveredCategory(hoveredCategory)}
              className="bg-white shadow-lg p-5 rounded-lg text-sm border border-gray-200 w-[750px] max-w-[min(750px,calc(100vw-14rem))] max-h-[70vh] overflow-y-auto transition-all duration-300 ease-in-out"
            >
              <div className="grid grid-cols-4 gap-4">
                {categories[hoveredCategory].subcategories.map(
                  (group, groupIndex) => (
                    <div
                      key={groupIndex}
                      className="p-4 bg-gray-100 rounded-lg hover:shadow-lg transition-all border border-gray-200">
                      <h3
                        onClick={() =>
                          handleGroupClick(
                            categories[hoveredCategory].name,
                            group.group
                          )
                        }
                        className="font-semibold text-gray-700 mb-2 border-b pb-1 text-[14px] uppercase tracking-wide cursor-pointer hover:text-blue-900">
                        {group.group}
                      </h3>
                      <ul className="space-y-1">
                        {group.items.map((item, itemIndex) => (
                          <li key={itemIndex}>
                            <button
                              onClick={() =>
                                handleItemClick(
                                  categories[hoveredCategory].name,
                                  group.group,
                                  item
                                )
                              }
                              className="block w-full text-left text-gray-600 hover:text-blue-900 transition-all text-xs cursor-pointer px-2 py-1 rounded hover:bg-blue-200">
                              {item}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AllCategories;
