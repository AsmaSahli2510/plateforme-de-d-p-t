import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import debounce from "lodash.debounce";
import {
  FiUpload,
  FiX,
  FiSearch,
  FiCheck,
  FiTrash2,
  FiArrowUp,
  FiArrowDown,
} from "react-icons/fi";
import { toast } from "react-toastify";

const API = "http://localhost:8000/api";

const SLOT_LABELS = {
  main: "Grande affiche principale",
  "left-top": "Petite affiche 1 (gauche haut)",
  "left-bottom": "Petite affiche 2 (gauche bas)",
  "right-top": "Petite affiche 3 (droite haut)",
  "right-bottom": "Petite affiche 4 (droite bas)",
};

const SLOT_ORDER = ["main", "left-top", "left-bottom", "right-top", "right-bottom"];

/* ---------------------------------------------------------------------- */
/*  Product picker used inside the banner editor modal                     */
/* ---------------------------------------------------------------------- */
const ProductPicker = ({ selectedProduct, onSelect }) => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const search = useCallback(
    debounce(async (q) => {
      setLoading(true);
      try {
        const res = await axios.get(`${API}/products/search`, {
          params: { q, limit: 8 },
        });
        setResults(res.data.products || []);
      } catch (err) {
        console.error("Product search error:", err);
      } finally {
        setLoading(false);
      }
    }, 400),
    []
  );

  useEffect(() => {
    if (open) search(query);
  }, [query, open, search]);

  return (
    <div className="relative">
      <label className="block text-sm font-medium text-gray-700 mb-1">
        Produit lié (optionnel)
      </label>
      {selectedProduct ? (
        <div className="flex items-center justify-between border rounded-lg px-3 py-2 bg-gray-50">
          <div className="flex items-center gap-2 min-w-0">
            {selectedProduct.images?.[0]?.url && (
              <img
                src={selectedProduct.images[0].url}
                alt=""
                className="w-8 h-8 rounded object-cover flex-shrink-0"
              />
            )}
            <span className="text-sm text-gray-800 truncate">
              {selectedProduct.name}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSelect(null)}
            className="text-gray-400 hover:text-red-500 flex-shrink-0"
          >
            <FiX />
          </button>
        </div>
      ) : (
        <div>
          <div className="relative">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={query}
              onFocus={() => setOpen(true)}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un produit..."
              className="w-full border rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          {open && (
            <div className="mt-1 border rounded-lg bg-white shadow-lg max-h-56 overflow-y-auto">
              {loading && (
                <div className="px-3 py-2 text-sm text-gray-400">
                  Recherche...
                </div>
              )}
              {!loading && results.length === 0 && (
                <div className="px-3 py-2 text-sm text-gray-400">
                  Aucun produit trouvé
                </div>
              )}
              {results.map((p) => (
                <button
                  type="button"
                  key={p._id}
                  onClick={() => {
                    onSelect(p);
                    setOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-gray-50 text-sm"
                >
                  {p.images?.[0]?.url && (
                    <img
                      src={p.images[0].url}
                      alt=""
                      className="w-8 h-8 rounded object-cover"
                    />
                  )}
                  <span className="truncate">{p.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/* ---------------------------------------------------------------------- */
/*  Banner edit modal                                                      */
/* ---------------------------------------------------------------------- */
const BannerEditModal = ({ slot, banner, onClose, onSaved }) => {
  const [imagePreview, setImagePreview] = useState(banner?.image?.url || "");
  const [imageFile, setImageFile] = useState(null);
  const [product, setProduct] = useState(banner?.product || null);
  const [title, setTitle] = useState(banner?.title || "");
  const [subtitle, setSubtitle] = useState(banner?.subtitle || "");
  const [isActive, setIsActive] = useState(banner?.isActive !== false);
  const [saving, setSaving] = useState(false);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      let image = banner?.image?.url ? banner.image : null;

      if (imageFile) {
        const formData = new FormData();
        formData.append("image", imageFile);
        const uploadRes = await axios.post(`${API}/homepage/upload-image`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        image = uploadRes.data.image;
      }

      const payload = {
        banners: [
          {
            slot,
            image,
            product: product?._id || null,
            title,
            subtitle,
            isActive,
          },
        ],
      };

      const res = await axios.put(`${API}/homepage/banners`, payload);
      toast.success("Bannière mise à jour");
      onSaved(res.data.config);
      onClose();
    } catch (err) {
      console.error("Error saving banner:", err);
      toast.error(err.response?.data?.message || "Échec de la mise à jour");
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-800">
            {SLOT_LABELS[slot]}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700">
            <FiX size={20} />
          </button>
        </div>

        <div className="space-y-4">
          {/* Image */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Image</label>
            {imagePreview ? (
              <div className="relative">
                <img
                  src={imagePreview}
                  alt="Banner preview"
                  className="w-full h-40 object-cover rounded-lg border"
                />
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="absolute top-2 right-2 bg-white/90 rounded-full p-1.5 text-red-500 hover:bg-white shadow"
                >
                  <FiTrash2 size={14} />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center h-40 border-2 border-dashed rounded-lg cursor-pointer hover:border-blue-400 text-gray-400">
                <FiUpload size={24} />
                <span className="text-sm mt-2">Choisir une image</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </label>
            )}
          </div>

          {/* Product */}
          <ProductPicker selectedProduct={product} onSelect={setProduct} />

          {/* Title / subtitle */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Titre (optionnel)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Sous-titre (optionnel)
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="rounded"
            />
            Afficher cette bannière sur la page d'accueil
          </label>
        </div>

        <div className="flex justify-end gap-2 mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm rounded-lg border text-gray-600 hover:bg-gray-50"
          >
            Annuler
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 flex items-center gap-1"
          >
            {saving ? "Enregistrement..." : (
              <>
                <FiCheck /> Enregistrer
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------------------------------------------------------------- */
/*  Single slide editor, used inside the main carousel manager             */
/* ---------------------------------------------------------------------- */
const MainSlideEditModal = ({ slide, onClose, onSave }) => {
  const [imagePreview, setImagePreview] = useState(slide?.image?.url || "");
  const [imageFile, setImageFile] = useState(null);
  const [product, setProduct] = useState(slide?.product || null);
  const [title, setTitle] = useState(slide?.title || "");
  const [subtitle, setSubtitle] = useState(slide?.subtitle || "");
  const [isActive, setIsActive] = useState(slide?.isActive !== false);
  const [saving, setSaving] = useState(false);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview("");
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      let image = slide?.image?.url ? slide.image : null;
      if (!imagePreview) image = null;

      if (imageFile) {
        const formData = new FormData();
        formData.append("image", imageFile);
        const uploadRes = await axios.post(`${API}/homepage/upload-image`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        image = uploadRes.data.image;
      }

      onSave({
        _id: slide?._id,
        image,
        product: product || null,
        title,
        subtitle,
        isActive,
      });
      onClose();
    } catch (err) {
      console.error("Error preparing slide:", err);
      toast.error(err.response?.data?.message || "Échec de l'envoi de l'image");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-800">
            {slide ? "Modifier la diapositive" : "Nouvelle diapositive"}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700">
            <FiX size={20} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Image</label>
            {imagePreview ? (
              <div className="relative">
                <img
                  src={imagePreview}
                  alt="Slide preview"
                  className="w-full h-40 object-cover rounded-lg border"
                />
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="absolute top-2 right-2 bg-white/90 rounded-full p-1.5 text-red-500 hover:bg-white shadow"
                >
                  <FiTrash2 size={14} />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center h-40 border-2 border-dashed rounded-lg cursor-pointer hover:border-blue-400 text-gray-400">
                <FiUpload size={24} />
                <span className="text-sm mt-2">Choisir une image</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </label>
            )}
          </div>

          <ProductPicker selectedProduct={product} onSelect={setProduct} />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Titre (optionnel)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Sous-titre (optionnel)
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="rounded"
            />
            Afficher cette diapositive sur la page d'accueil
          </label>
        </div>

        <div className="flex justify-end gap-2 mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm rounded-lg border text-gray-600 hover:bg-gray-50"
          >
            Annuler
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !imagePreview}
            className="px-4 py-2 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 flex items-center gap-1"
          >
            {saving ? "Envoi..." : (
              <>
                <FiCheck /> Valider la diapositive
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------------------------------------------------------------- */
/*  Main carousel manager: add / edit / reorder / remove carousel slides   */
/* ---------------------------------------------------------------------- */
const MainCarouselModal = ({ mainBanners, onClose, onSaved }) => {
  const [slides, setSlides] = useState(
    (mainBanners || [])
      .slice()
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((b) => ({
        _id: b._id,
        image: b.image || {},
        product: b.product || null,
        title: b.title || "",
        subtitle: b.subtitle || "",
        isActive: b.isActive !== false,
      }))
  );
  const [editingIndex, setEditingIndex] = useState(null); // number | "new" | null
  const [saving, setSaving] = useState(false);

  const moveSlide = (index, direction) => {
    setSlides((prev) => {
      const next = [...prev];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const removeSlide = (index) => {
    setSlides((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSlideSaved = (slideData) => {
    setSlides((prev) => {
      if (editingIndex === "new" || editingIndex === null) {
        return [...prev, slideData];
      }
      const next = [...prev];
      next[editingIndex] = { ...next[editingIndex], ...slideData };
      return next;
    });
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      const payload = {
        mainBanners: slides.map((s) => ({
          image: s.image?.url ? s.image : null,
          product: s.product?._id || s.product || null,
          title: s.title,
          subtitle: s.subtitle,
          isActive: s.isActive,
        })),
      };
      const res = await axios.put(`${API}/homepage/main-banners`, payload);
      toast.success("Carrousel mis à jour");
      onSaved(res.data.config);
      onClose();
    } catch (err) {
      console.error("Error saving main carousel:", err);
      toast.error(err.response?.data?.message || "Échec de la mise à jour");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-lg font-bold text-gray-800">
            Carrousel de l'affiche principale
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700">
            <FiX size={20} />
          </button>
        </div>
        <p className="text-sm text-gray-500 mb-4">
          Ajoutez plusieurs diapositives : elles défilent automatiquement sur
          la page d'accueil, chacune pouvant pointer vers un produit différent.
        </p>

        <div className="space-y-3">
          {slides.map((slide, index) => (
            <div
              key={slide._id || index}
              className="flex items-center gap-3 border rounded-lg px-3 py-2"
            >
              <div className="flex flex-col">
                <button
                  type="button"
                  onClick={() => moveSlide(index, -1)}
                  disabled={index === 0}
                  className="text-gray-400 hover:text-gray-700 disabled:opacity-30"
                >
                  <FiArrowUp size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => moveSlide(index, 1)}
                  disabled={index === slides.length - 1}
                  className="text-gray-400 hover:text-gray-700 disabled:opacity-30"
                >
                  <FiArrowDown size={12} />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setEditingIndex(index)}
                className="w-16 h-16 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0 border"
              >
                {slide.image?.url ? (
                  <img src={slide.image.url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400">
                    <FiUpload size={16} />
                  </div>
                )}
              </button>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 truncate">
                  {slide.title || `Diapositive ${index + 1}`}
                </p>
                <p className="text-xs text-gray-500 truncate">
                  {slide.product?.name
                    ? `→ ${slide.product.name}`
                    : "Aucun produit lié"}
                  {slide.isActive === false && " · Masquée"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setEditingIndex(index)}
                className="text-sm text-blue-600 hover:text-blue-700 flex-shrink-0"
              >
                Modifier
              </button>
              <button
                type="button"
                onClick={() => removeSlide(index)}
                className="text-gray-400 hover:text-red-500 flex-shrink-0"
              >
                <FiTrash2 size={16} />
              </button>
            </div>
          ))}

          {slides.length === 0 && (
            <p className="text-sm text-gray-400 text-center py-6 border border-dashed rounded-lg">
              Aucune diapositive pour l'instant
            </p>
          )}

          <button
            type="button"
            onClick={() => setEditingIndex("new")}
            className="w-full py-2 border-2 border-dashed rounded-lg text-sm text-gray-500 hover:border-blue-400 hover:text-blue-600"
          >
            + Ajouter une diapositive
          </button>
        </div>

        <div className="flex justify-end gap-2 mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm rounded-lg border text-gray-600 hover:bg-gray-50"
          >
            Annuler
          </button>
          <button
            onClick={handleSaveAll}
            disabled={saving}
            className="px-4 py-2 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 flex items-center gap-1"
          >
            {saving ? "Enregistrement..." : (
              <>
                <FiCheck /> Enregistrer le carrousel
              </>
            )}
          </button>
        </div>
      </div>

      {editingIndex !== null && (
        <MainSlideEditModal
          slide={editingIndex === "new" ? null : slides[editingIndex]}
          onClose={() => setEditingIndex(null)}
          onSave={handleSlideSaved}
        />
      )}
    </div>
  );
};

/* ---------------------------------------------------------------------- */
/*  Banner slot tile (in the admin grid preview)                           */
/* ---------------------------------------------------------------------- */
const BannerSlotTile = ({ slot, banner, big, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`relative w-full overflow-hidden rounded-lg border-2 border-dashed transition-colors text-left ${
      big ? "h-full min-h-[220px]" : "h-[105px]"
    } ${
      banner?.image?.url
        ? "border-transparent"
        : "border-gray-300 hover:border-blue-400 bg-gray-50"
    }`}
  >
    {banner?.image?.url ? (
      <>
        <img
          src={banner.image.url}
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-black/30 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
          <span className="text-white text-xs font-medium bg-black/60 px-2 py-1 rounded">
            Modifier
          </span>
        </div>
        {banner.isActive === false && (
          <span className="absolute top-1 left-1 bg-gray-800/80 text-white text-[10px] px-1.5 py-0.5 rounded">
            Masquée
          </span>
        )}
        {banner.product?.name && (
          <span className="absolute bottom-1 left-1 right-1 bg-black/60 text-white text-[10px] px-1.5 py-0.5 rounded truncate">
            → {banner.product.name}
          </span>
        )}
      </>
    ) : (
      <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-gray-400 p-2 text-center">
        <FiUpload />
        <span className="text-[11px]">{SLOT_LABELS[slot]}</span>
      </div>
    )}
  </button>
);

/* ---------------------------------------------------------------------- */
/*  Main carousel slot tile: preview of the first slide + slide count      */
/* ---------------------------------------------------------------------- */
const MainCarouselSlotTile = ({ slides, onClick }) => {
  const first = slides?.[0];
  const activeCount = slides?.filter((s) => s.isActive !== false).length || 0;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative w-full h-full min-h-[220px] overflow-hidden rounded-lg border-2 border-dashed transition-colors text-left ${
        first?.image?.url
          ? "border-transparent"
          : "border-gray-300 hover:border-blue-400 bg-gray-50"
      }`}
    >
      {first?.image?.url ? (
        <>
          <img
            src={first.image.url}
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/30 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
            <span className="text-white text-xs font-medium bg-black/60 px-2 py-1 rounded">
              Gérer le carrousel
            </span>
          </div>
          <span className="absolute top-1 left-1 bg-gray-800/80 text-white text-[10px] px-1.5 py-0.5 rounded">
            {slides.length} diapositive{slides.length > 1 ? "s" : ""}
            {activeCount !== slides.length ? ` (${activeCount} visible${activeCount > 1 ? "s" : ""})` : ""}
          </span>
        </>
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-gray-400 p-2 text-center">
          <FiUpload />
          <span className="text-[11px]">{SLOT_LABELS.main}</span>
          <span className="text-[10px]">(carrousel)</span>
        </div>
      )}
    </button>
  );
};

/* ---------------------------------------------------------------------- */
/*  Featured categories editor                                             */
/* ---------------------------------------------------------------------- */
const FeaturedCategoriesEditor = ({ featuredCategories, onSaved }) => {
  const [allCategories, setAllCategories] = useState([]);
  const [selected, setSelected] = useState([]); // [{ category, image, order }]
  const [saving, setSaving] = useState(false);
  const [uploadingFor, setUploadingFor] = useState(null);

  useEffect(() => {
    axios
      .get(`${API}/categories`)
      .then((res) => setAllCategories(res.data.categories || res.data || []))
      .catch((err) => console.error("Error fetching categories:", err));
  }, []);

  useEffect(() => {
    setSelected(
      (featuredCategories || [])
        .filter((fc) => fc.category)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .map((fc) => ({
          categoryId: fc.category._id,
          name: fc.category.name,
          image: fc.image || {},
        }))
    );
  }, [featuredCategories]);

  const isSelected = (id) => selected.some((s) => s.categoryId === id);

  const toggleCategory = (cat) => {
    if (isSelected(cat._id)) {
      setSelected((prev) => prev.filter((s) => s.categoryId !== cat._id));
    } else {
      setSelected((prev) => [...prev, { categoryId: cat._id, name: cat.name, image: {} }]);
    }
  };

  const moveItem = (index, direction) => {
    setSelected((prev) => {
      const next = [...prev];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const handleImageUpload = async (categoryId, file) => {
    setUploadingFor(categoryId);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await axios.post(`${API}/homepage/upload-image`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setSelected((prev) =>
        prev.map((s) =>
          s.categoryId === categoryId ? { ...s, image: res.data.image } : s
        )
      );
    } catch (err) {
      console.error("Error uploading category image:", err);
      toast.error("Échec de l'envoi de l'image");
    } finally {
      setUploadingFor(null);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        featuredCategories: selected.map((s, index) => ({
          category: s.categoryId,
          image: s.image?.url ? s.image : null,
          order: index,
        })),
      };
      const res = await axios.put(`${API}/homepage/featured-categories`, payload);
      toast.success("Catégories mises à jour");
      onSaved(res.data.config);
    } catch (err) {
      console.error("Error saving featured categories:", err);
      toast.error(err.response?.data?.message || "Échec de la mise à jour");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-bold text-gray-800">Achetez par catégorie</h3>
          <p className="text-sm text-gray-500">
            Choisissez les catégories affichées sur la page d'accueil, dans l'ordre voulu.
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-4 py-2 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? "Enregistrement..." : "Enregistrer"}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* All categories checklist */}
        <div>
          <h4 className="text-sm font-semibold text-gray-600 mb-2">Toutes les catégories</h4>
          <div className="border rounded-lg divide-y max-h-80 overflow-y-auto">
            {allCategories.map((cat) => (
              <label
                key={cat._id}
                className="flex items-center gap-3 px-3 py-2 hover:bg-gray-50 cursor-pointer text-sm"
              >
                <input
                  type="checkbox"
                  checked={isSelected(cat._id)}
                  onChange={() => toggleCategory(cat)}
                  className="rounded"
                />
                {cat.name}
              </label>
            ))}
            {allCategories.length === 0 && (
              <p className="px-3 py-2 text-sm text-gray-400">Aucune catégorie</p>
            )}
          </div>
        </div>

        {/* Selected categories, ordered, with image upload */}
        <div>
          <h4 className="text-sm font-semibold text-gray-600 mb-2">
            Sélectionnées (ordre d'affichage)
          </h4>
          <div className="border rounded-lg divide-y max-h-80 overflow-y-auto">
            {selected.map((s, index) => (
              <div key={s.categoryId} className="flex items-center gap-3 px-3 py-2 text-sm">
                <div className="flex flex-col">
                  <button
                    type="button"
                    onClick={() => moveItem(index, -1)}
                    disabled={index === 0}
                    className="text-gray-400 hover:text-gray-700 disabled:opacity-30"
                  >
                    <FiArrowUp size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(index, 1)}
                    disabled={index === selected.length - 1}
                    className="text-gray-400 hover:text-gray-700 disabled:opacity-30"
                  >
                    <FiArrowDown size={12} />
                  </button>
                </div>

                <label className="w-10 h-10 rounded-lg border overflow-hidden bg-gray-100 flex-shrink-0 cursor-pointer flex items-center justify-center relative">
                  {uploadingFor === s.categoryId ? (
                    <span className="text-[9px] text-gray-400">...</span>
                  ) : s.image?.url ? (
                    <img src={s.image.url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <FiUpload size={14} className="text-gray-400" />
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleImageUpload(s.categoryId, file);
                    }}
                  />
                </label>

                <span className="flex-1 truncate">{s.name}</span>

                <button
                  type="button"
                  onClick={() => toggleCategory({ _id: s.categoryId })}
                  className="text-gray-400 hover:text-red-500"
                >
                  <FiX size={16} />
                </button>
              </div>
            ))}
            {selected.length === 0 && (
              <p className="px-3 py-2 text-sm text-gray-400">
                Aucune catégorie sélectionnée
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------------------------------------------------------------- */
/*  Main component                                                         */
/* ---------------------------------------------------------------------- */
const DashHomepage = () => {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editingSlot, setEditingSlot] = useState(null);
  const [managingCarousel, setManagingCarousel] = useState(false);

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/homepage`);
      setConfig(res.data.config);
    } catch (err) {
      console.error("Error fetching homepage config:", err);
      toast.error("Échec du chargement de la configuration");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  if (loading) {
    return <div className="p-6 text-gray-500">Chargement...</div>;
  }

  const bySlot = Object.fromEntries(
    (config?.banners || []).filter((b) => b.slot !== "main").map((b) => [b.slot, b])
  );
  const mainSlides = (config?.banners || [])
    .filter((b) => b.slot === "main")
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-1">Bannières de la page d'accueil</h3>
        <p className="text-sm text-gray-500 mb-4">
          Cliquez sur une bannière pour changer son image, le produit associé et son texte.
          L'affiche principale (au centre) est un carrousel : vous pouvez y ajouter
          plusieurs diapositives, chacune liée à un produit différent.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_2fr_1fr] md:grid-rows-2 gap-3 md:h-[360px]">
          <div className="md:col-start-2 md:row-start-1 md:row-span-2">
            <MainCarouselSlotTile
              slides={mainSlides}
              onClick={() => setManagingCarousel(true)}
            />
          </div>
          <div className="md:col-start-1 md:row-start-1">
            <BannerSlotTile
              slot="left-top"
              banner={bySlot["left-top"]}
              onClick={() => setEditingSlot("left-top")}
            />
          </div>
          <div className="md:col-start-1 md:row-start-2">
            <BannerSlotTile
              slot="left-bottom"
              banner={bySlot["left-bottom"]}
              onClick={() => setEditingSlot("left-bottom")}
            />
          </div>
          <div className="md:col-start-3 md:row-start-1">
            <BannerSlotTile
              slot="right-top"
              banner={bySlot["right-top"]}
              onClick={() => setEditingSlot("right-top")}
            />
          </div>
          <div className="md:col-start-3 md:row-start-2">
            <BannerSlotTile
              slot="right-bottom"
              banner={bySlot["right-bottom"]}
              onClick={() => setEditingSlot("right-bottom")}
            />
          </div>
        </div>
      </div>

      <FeaturedCategoriesEditor
        featuredCategories={config?.featuredCategories}
        onSaved={setConfig}
      />

      {editingSlot && (
        <BannerEditModal
          slot={editingSlot}
          banner={bySlot[editingSlot]}
          onClose={() => setEditingSlot(null)}
          onSaved={setConfig}
        />
      )}

      {managingCarousel && (
        <MainCarouselModal
          mainBanners={mainSlides}
          onClose={() => setManagingCarousel(false)}
          onSaved={setConfig}
        />
      )}
    </div>
  );
};

export default DashHomepage;
