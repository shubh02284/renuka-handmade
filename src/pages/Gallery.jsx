
import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { Link } from "react-router-dom";

const API_URL =
  "https://script.google.com/macros/s/AKfycbwQsxgeF07naA26gfe0Uux_G6UrMa7G4a2rAzQ-elGVt8OsXcGJJoFF7mlCBspnWzAISw/exec";

function Gallery() {
  const [products, setProducts] = useState([]);
  const [offers, setOffers] = useState([]);
  const [showAll, setShowAll] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [productRes, offerRes] = await Promise.all([
          fetch(`${API_URL}?action=getProducts`),
          fetch(`${API_URL}?action=getOffers`),
        ]);

        if (!productRes.ok || !offerRes.ok) {
          throw new Error("Failed to fetch data");
        }

        const productData = await productRes.json();
        const offerData = await offerRes.json();

        setProducts(Array.isArray(productData) ? productData : []);
        setOffers(Array.isArray(offerData) ? offerData : []);
      } catch (err) {
        console.error("Gallery data error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const today = new Date();
  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  const activeOffers = offers.filter((offer) => {
    const active =
      offer.active === true ||
      String(offer.active).toLowerCase() === "true";

    const startValid =
      !offer.startDate ||
      todayString >= String(offer.startDate).slice(0, 10);

    const endValid =
      !offer.endDate ||
      todayString <= String(offer.endDate).slice(0, 10);

    const noCoupon = !String(offer.coupon || "").trim();

    return active && startValid && endValid && noCoupon;
  });

  const getProductPrice = (price) => {
    const value = Number(String(price || "").replace(/[^0-9.]/g, ""));
    return Number.isFinite(value) ? value : 0;
  };

  const getSelectedProducts = (offer) => {
    let selected = offer.selectedProducts || [];

    if (typeof selected === "string") {
      try {
        selected = JSON.parse(selected);
      } catch {
        selected = selected.split(",");
      }
    }

    if (!Array.isArray(selected)) return [];

    return selected.map((product) => {
      if (typeof product === "object" && product !== null) {
        return String(
          product.id || product.productId || product.title || ""
        );
      }

      return String(product);
    });
  };

  const getProductOffer = (item) => {
    const originalPrice = getProductPrice(item.price);

    if (!originalPrice) return null;

    let bestOffer = null;

    activeOffers.forEach((offer) => {
      const amount = Number(offer.amount);
      if (!amount || amount <= 0) return;

      const type = String(offer.type || "")
        .toLowerCase()
        .replace(/[\s_-]/g, "");

      const selectedProducts = getSelectedProducts(offer);

      const isSelectedOffer =
        type.includes("selected") || selectedProducts.length > 0;

      if (isSelectedOffer) {
        const isProductSelected = selectedProducts.some(
          (selectedId) =>
            selectedId === String(item.id) ||
            selectedId === String(item.title)
        );

        if (!isProductSelected) return;
      }

      let discount = 0;
      let label = "";

      if (
        type === "percentage" ||
        type === "selected" ||
        type === "selectedproducts"
      ) {
        if (amount > 100) return;

        discount = (originalPrice * amount) / 100;
        label = `${amount}% OFF`;
      } else if (type === "flat") {
        discount = amount;
        label = `₹${amount} OFF`;
      } else {
        return;
      }

      discount = Math.min(discount, originalPrice);

      if (!bestOffer || discount > bestOffer.discount) {
        bestOffer = {
          discount,
          finalPrice: originalPrice - discount,
          label,
        };
      }
    });

    return bestOffer;
  };

  const featuredArtworks = products.filter(
    (item) => item.category === "Featured"
  );

  const otherArtworks = products.filter(
    (item) => item.category === "Other"
  );

  const renderProducts = (items) => (
    <div className="grid md:grid-cols-3 gap-8">
      {items.map((item) => {
        const productOffer = getProductOffer(item);

        return (
          <div
            key={item.id}
            className="bg-white rounded-xl overflow-hidden shadow-md hover:shadow-2xl hover:-translate-y-2 transition duration-300"
          >
            <div className="overflow-hidden bg-amber-100 relative">
              <img
                src={item.image}
                alt={item.title || "Handmade artwork"}
                referrerPolicy="no-referrer"
                loading="lazy"
                onError={(e) => {
                  console.error("Image failed:", item.image);
                  e.currentTarget.alt = "Image could not be loaded";
                }}
                className="w-full h-64 object-cover hover:scale-110 transition duration-500"
              />

              {productOffer && (
                <span className="absolute top-3 right-3 bg-red-600 text-white text-sm font-bold px-3 py-2 rounded-full shadow">
                  {productOffer.label}
                </span>
              )}
            </div>

            <div className="p-5">
              <h3 className="text-xl font-semibold text-amber-900">
                {item.title}
              </h3>

              {productOffer ? (
                <div className="mt-2">
                  <p className="text-gray-500 line-through text-base">
                    {item.price}
                  </p>

                  <p className="text-xl font-bold text-green-700">
                    ₹{productOffer.finalPrice.toLocaleString("en-IN", {
                      maximumFractionDigits: 2,
                    })}
                  </p>
                </div>
              ) : (
                <p className="mt-2 text-lg font-bold text-green-700">
                  {item.price}
                </p>
              )}

              <p className="mt-2 text-amber-700">
                Made on Request
              </p>

              <Link
                to="/orders"
                state={{
                  artwork: item.title,
                  price: item.price,
                }}
                className="inline-block mt-4 bg-amber-800 text-white px-4 py-2 rounded-lg hover:bg-amber-900 transition"
              >
                Request Similar Artwork
              </Link>
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <>
      <Navbar />

      <section className="bg-amber-50 py-20">
        <div className="max-w-6xl mx-auto px-6">
          <h1 className="text-5xl font-bold text-center text-amber-900">
            Gallery
          </h1>

          <p className="text-center text-amber-700 mt-4">
            Explore handmade creations crafted with creativity and care.
          </p>

          {loading ? (
            <p className="text-center mt-12 text-amber-800">
              Loading creations...
            </p>
          ) : (
            <>
              {featuredArtworks.length > 0 && (
                <>
                  <h2 className="text-3xl font-bold text-amber-900 mt-12 mb-8">
                    Featured Creations
                  </h2>

                  {renderProducts(featuredArtworks)}
                </>
              )}

              {otherArtworks.length > 0 && (
                <>
                  <div className="text-center mt-16">
                    <h2 className="text-3xl font-bold text-amber-900">
                      All Other Handmade Creations
                    </h2>

                    <p className="text-amber-700 mt-3">
                      Explore more custom artwork, décor pieces and creative handmade designs.
                    </p>
                  </div>

                  <div className="mt-10">
                    {renderProducts(showAll ? otherArtworks : [])}
                  </div>

                  <div className="text-center mt-10">
                    <button
                      onClick={() => setShowAll(!showAll)}
                      className="bg-amber-800 text-white px-6 py-3 rounded-lg hover:bg-amber-900 transition"
                    >
                      {showAll ? "Show Less" : "View More Creations"}
                    </button>
                  </div>
                </>
              )}

              {products.length === 0 && (
                <p className="text-center mt-12">
                  No creations available yet.
                </p>
              )}
            </>
          )}
        </div>
      </section>

      <Footer />
    </>
  );
}

export default Gallery;
