
import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { Link } from "react-router-dom";

const API_URL =
  "https://script.google.com/macros/s/AKfycbwQsxgeF07naA26gfe0Uux_G6UrMa7G4a2rAzQ-elGVt8OsXcGJJoFF7mlCBspnWzAISw/exec";

function Gallery() {
  const [products, setProducts] = useState([]);
  const [showAll, setShowAll] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_URL}?action=getProducts`)
      .then((res) => {
        if (!res.ok) {
          throw new Error("Failed to fetch products");
        }
        return res.json();
      })
      .then((data) => {
        if (Array.isArray(data)) {
          setProducts(data);
        } else {
          console.error("Invalid product data:", data);
        }
      })
      .catch((err) => console.error("Products error:", err))
      .finally(() => setLoading(false));
  }, []);

  const featuredArtworks = products.filter(
    (item) => item.category === "Featured"
  );

  const otherArtworks = products.filter(
    (item) => item.category === "Other"
  );

  const renderProducts = (items) => (
    <div className="grid md:grid-cols-3 gap-8">
      {items.map((item) => (
        <div
          key={item.id}
          className="bg-white rounded-xl overflow-hidden shadow-md hover:shadow-2xl hover:-translate-y-2 transition duration-300"
        >
          <div className="overflow-hidden bg-amber-100">
            <img
              src={item.image}
              alt={item.title || "Handmade artwork"}
              referrerPolicy="no-referrer"
              loading="lazy"
              onLoad={() =>
                console.log("Image loaded:", item.title)
              }
              onError={(e) => {
                console.error("Image failed:", item.image);
                e.currentTarget.alt = "Image could not be loaded";
              }}
              className="w-full h-64 object-cover hover:scale-110 transition duration-500"
            />
          </div>

          <div className="p-5">
            <h3 className="text-xl font-semibold text-amber-900">
              {item.title}
            </h3>

            <p className="mt-2 text-lg font-bold text-green-700">
              {item.price}
            </p>

            <p className="mt-2 text-amber-700">
              Made on Request
            </p>

            <Link
              to="/orders"
              state={{ artwork: item.title }}
              className="inline-block mt-4 bg-amber-800 text-white px-4 py-2 rounded-lg hover:bg-amber-900 transition"
            >
              Request Similar Artwork
            </Link>
          </div>
        </div>
      ))}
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
                    {renderProducts(
                      showAll ? otherArtworks : []
                    )}
                  </div>

                  <div className="text-center mt-10">
                    <button
                      onClick={() => setShowAll(!showAll)}
                      className="bg-amber-800 text-white px-6 py-3 rounded-lg hover:bg-amber-900 transition"
                    >
                      {showAll
                        ? "Show Less"
                        : "View More Creations"}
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
