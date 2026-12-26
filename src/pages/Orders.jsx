
import { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useLocation } from "react-router-dom";

const API_URL =
  "https://script.google.com/macros/s/AKfycbwQsxgeF07naA26gfe0Uux_G6UrMa7G4a2rAzQ-elGVt8OsXcGJJoFF7mlCBspnWzAISw/exec";

function Orders() {
  const location = useLocation();

  const selectedArtwork = location.state?.artwork || "";
  const selectedPriceText = location.state?.price || "";

  const selectedPrice =
    Number(String(selectedPriceText).replace(/[^\d.]/g, "")) || 0;

  const isGalleryOrder =
    Boolean(selectedArtwork) && selectedPrice > 0;

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    instagram: "",
    email: "",
    artwork: selectedArtwork,
    description: "",
  });

  const [loading, setLoading] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  const [offers, setOffers] = useState([]);
  const [products, setProducts] = useState([]);
  const [offersLoading, setOffersLoading] = useState(true);

  const [orderAmount, setOrderAmount] = useState(
    isGalleryOrder ? String(selectedPrice) : ""
  );

  const [couponCode, setCouponCode] = useState("");
  const [appliedOffer, setAppliedOffer] = useState(null);
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponMessage, setCouponMessage] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [offerRes, productRes] = await Promise.all([
          fetch(`${API_URL}?action=getOffers`),
          fetch(`${API_URL}?action=getProducts`),
        ]);

        if (!offerRes.ok || !productRes.ok) {
          throw new Error("Unable to fetch data");
        }

        const offerData = await offerRes.json();
        const productData = await productRes.json();

        setOffers(
          Array.isArray(offerData)
            ? offerData.map((offer) => ({
                ...offer,
                active:
                  offer.active === true ||
                  String(offer.active).toLowerCase() === "true",
              }))
            : []
        );

        setProducts(Array.isArray(productData) ? productData : []);
      } catch (error) {
        console.error("Data fetch error:", error);
      } finally {
        setOffersLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const getToday = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  const normalizeDate = (value) => {
    if (!value) return "";

    if (value instanceof Date) {
      return `${value.getFullYear()}-${String(
        value.getMonth() + 1
      ).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
    }

    return String(value).slice(0, 10);
  };

  const isOfferValid = (offer, amount) => {
    if (!offer || !offer.active) return false;

    const today = getToday();
    const start = normalizeDate(offer.startDate);
    const end = normalizeDate(offer.endDate);

    if (start && start > today) return false;
    if (end && end < today) return false;
    if (amount < Number(offer.minOrder || 0)) return false;

    return true;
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
        ).trim();
      }

      return String(product).trim();
    });
  };

  // Automatic offers: Apply general offers to manual orders too.
  const getAutomaticOffer = () => {
    const amount = Number(orderAmount);

    if (!amount || amount <= 0) return null;

    const selectedProduct = selectedArtwork
      ? products.find(
          (product) =>
            String(product.title).toLowerCase() ===
            String(selectedArtwork).toLowerCase()
        )
      : null;

    const productIdentifiers = [
      ...(selectedArtwork
        ? [String(selectedArtwork).toLowerCase()]
        : []),
      ...(selectedProduct
        ? [
            String(selectedProduct.id).toLowerCase(),
            String(selectedProduct.title).toLowerCase(),
          ]
        : []),
    ];

    let bestOffer = null;

    offers.forEach((offer) => {
      if (!isOfferValid(offer, amount)) return;

      // Coupon offers are handled separately.
      if (String(offer.coupon || "").trim()) return;

      const type = String(offer.type || "")
        .toLowerCase()
        .replace(/[\s_-]/g, "");

      const selectedProducts = getSelectedProducts(offer);

      const isSelectedOffer =
        type.includes("selected") || selectedProducts.length > 0;

      if (type.includes("combo") || type === "shipping") return;

      // Selected-product offers only apply to matching Gallery artwork.
      if (isSelectedOffer) {
        if (!selectedArtwork) return;

        const matches = selectedProducts.some((id) =>
          productIdentifiers.includes(String(id).toLowerCase())
        );

        if (!matches) return;
      }

      const offerAmount = Number(offer.amount);
      let amountOff = 0;

      if (
        type === "percentage" ||
        type === "selectedproducts" ||
        type === "selected"
      ) {
        if (offerAmount <= 0 || offerAmount > 100) return;

        amountOff = (amount * offerAmount) / 100;
      } else if (type === "flat") {
        if (offerAmount <= 0) return;

        amountOff = offerAmount;
      } else {
        return;
      }

      amountOff = Math.min(amount, amountOff);

      if (!bestOffer || amountOff > bestOffer.discount) {
        bestOffer = {
          title: offer.title,
          discount: amountOff,
          type: offer.type,
        };
      }
    });

    return bestOffer;
  };

  const automaticOffer = getAutomaticOffer();
  const automaticDiscount = automaticOffer?.discount || 0;

  // Only the higher discount is applied.
  const discount = Math.max(automaticDiscount, couponDiscount);

  const winningOffer =
    couponDiscount > automaticDiscount
      ? appliedOffer
      : automaticOffer;

  const finalAmount = Math.max(
    0,
    Number(orderAmount || 0) - discount
  );

  const removeCoupon = () => {
    setCouponCode("");
    setAppliedOffer(null);
    setCouponDiscount(0);
    setCouponMessage("");
  };

  const applyCoupon = () => {
    setCouponMessage("");
    setAppliedOffer(null);
    setCouponDiscount(0);

    const amount = Number(orderAmount);
    const code = couponCode.trim().toUpperCase();

    if (!amount || amount <= 0) {
      setCouponMessage("Please enter a valid order amount.");
      return;
    }

    if (!code) {
      setCouponMessage("Please enter coupon code.");
      return;
    }

    if (offersLoading) {
      setCouponMessage("Please wait, offers are loading.");
      return;
    }

    const offer = offers.find(
      (item) =>
        item.coupon &&
        String(item.coupon).trim().toUpperCase() === code
    );

    if (!offer) {
      setCouponMessage("Invalid coupon code.");
      return;
    }

    if (!isOfferValid(offer, amount)) {
      setCouponMessage(
        "This coupon is inactive, expired, not started, or minimum order amount is not met."
      );
      return;
    }

    const type = String(offer.type || "").toLowerCase();
    let amountOff = 0;

    if (type === "percentage") {
      const percentage = Number(offer.amount);

      if (percentage <= 0 || percentage > 100) {
        setCouponMessage("Invalid discount percentage.");
        return;
      }

      amountOff = (amount * percentage) / 100;
    } else if (type === "flat") {
      amountOff = Number(offer.amount);

      if (amountOff <= 0) {
        setCouponMessage("Invalid flat discount.");
        return;
      }
    } else if (type === "shipping") {
      amountOff = 0;
    } else {
      setCouponMessage(
        "This offer needs product/order verification. Please contact us to redeem it."
      );
      return;
    }

    amountOff = Math.min(amount, amountOff);

    setAppliedOffer(offer);
    setCouponDiscount(amountOff);

    if (type === "shipping") {
      setCouponMessage("Free shipping coupon accepted!");
    } else if (amountOff > automaticDiscount) {
      setCouponMessage(
        "Coupon applied! You are getting the higher coupon discount."
      );
    } else if (automaticDiscount > 0) {
      setCouponMessage(
        "Coupon accepted, but your automatic offer gives a better discount."
      );
    } else {
      setCouponMessage("Coupon applied successfully!");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!orderAmount || Number(orderAmount) <= 0) {
      alert("Please enter a valid order amount.");
      return;
    }

    if (
      appliedOffer &&
      !isOfferValid(appliedOffer, Number(orderAmount))
    ) {
      alert("Your coupon is no longer valid. Please apply it again.");
      removeCoupon();
      return;
    }

    setLoading(true);

    try {
      let imageData = "";

      if (imageFile) {
        imageData = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(imageFile);
        });
      }

      await fetch(API_URL, {
        method: "POST",
        mode: "no-cors",
        body: JSON.stringify({
          ...formData,
          imageData,
          orderAmount: Number(orderAmount) || 0,
          couponCode:
            couponDiscount > automaticDiscount
              ? appliedOffer?.coupon || ""
              : "",
          appliedOffer: winningOffer?.title || "",
          discount,
          finalAmount,
        }),
      });

      setSubmitted(true);

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });

      setFormData({
        name: "",
        phone: "",
        instagram: "",
        email: "",
        artwork: selectedArtwork,
        description: "",
      });

      setImageFile(null);
      setOrderAmount(isGalleryOrder ? String(selectedPrice) : "");
      removeCoupon();
    } catch (error) {
      alert("Something went wrong. Please try again.");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Navbar />

      <section className="bg-amber-50 py-20 min-h-screen">
        <div className="max-w-3xl mx-auto px-6">
          <h1 className="text-5xl font-bold text-center text-amber-900">
            Custom Orders
          </h1>

          <p className="text-center text-amber-700 mt-4">
            Tell us about your dream artwork and we'll create
            something special for you.
          </p>

          {submitted && (
            <div className="mb-6 bg-green-100 border border-green-300 text-green-800 p-4 rounded-lg">
              <h3 className="font-bold text-lg">
                Order Request Submitted
              </h3>
              <p className="mt-1">
                Thank you for contacting Renuka Handmade.
                We have received your order request and will
                get back to you soon.
              </p>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="bg-white shadow-lg rounded-2xl p-8 mt-10"
          >
            <div className="mb-5">
              <label className="block mb-2 font-medium text-amber-900">
                Full Name *
              </label>
              <input
                type="text"
                name="name"
                required
                value={formData.name}
                onChange={handleChange}
                className="w-full border border-amber-200 rounded-lg p-3"
                placeholder="Enter your full name"
              />
            </div>

            <div className="mb-5">
              <label className="block mb-2 font-medium text-amber-900">
                Phone Number *
              </label>
              <input
                type="tel"
                name="phone"
                required
                value={formData.phone}
                onChange={handleChange}
                className="w-full border border-amber-200 rounded-lg p-3"
                placeholder="Enter phone number"
              />
            </div>

            <div className="mb-5">
              <label className="block mb-2 font-medium text-amber-900">
                Instagram Username
              </label>
              <input
                type="text"
                name="instagram"
                value={formData.instagram}
                onChange={handleChange}
                className="w-full border border-amber-200 rounded-lg p-3"
                placeholder="@username"
              />
            </div>

            <div className="mb-5">
              <label className="block mb-2 font-medium text-amber-900">
                Email *
              </label>
              <input
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
                className="w-full border border-amber-200 rounded-lg p-3"
                placeholder="example@email.com"
              />
            </div>

            <div className="mb-5">
              <label className="block mb-2 font-medium text-amber-900">
                Selected Artwork
              </label>
              <input
                type="text"
                value={selectedArtwork}
                readOnly
                className="w-full border border-amber-200 rounded-lg p-3 bg-gray-100"
              />
            </div>

            <div className="mb-5">
              <label className="block mb-2 font-medium text-amber-900">
                Order Description *
              </label>
              <textarea
                rows="5"
                required
                name="description"
                value={formData.description}
                onChange={handleChange}
                className="w-full border border-amber-200 rounded-lg p-3"
                placeholder="Describe your artwork requirement"
              />
            </div>

            <div className="mb-6">
              <label className="block mb-2 font-medium text-amber-900">
                Estimated Order Amount (₹) *
              </label>

              <input
                type="number"
                min="1"
                required
                value={orderAmount}
                readOnly={isGalleryOrder}
                onChange={(e) => {
                  setOrderAmount(e.target.value);
                  setAppliedOffer(null);
                  setCouponDiscount(0);
                  setCouponMessage("");
                }}
                className={`w-full border border-amber-200 rounded-lg p-3 ${
                  isGalleryOrder
                    ? "bg-gray-100 cursor-not-allowed"
                    : "bg-white"
                }`}
                placeholder="Enter estimated amount"
              />

              {isGalleryOrder ? (
                <p className="text-xs text-green-700 mt-2">
                  Product price automatically selected from Gallery.
                  This amount cannot be changed.
                </p>
              ) : (
                <p className="text-xs text-gray-500 mt-2">
                  Enter your estimated budget. Final price will be
                  confirmed by the artist.
                </p>
              )}
            </div>

            {automaticOffer && (
              <div className="mb-6 bg-green-50 border border-green-200 rounded-xl p-4">
                <p className="font-semibold text-green-800">
                  Automatic offer applied: {automaticOffer.title}
                </p>
                <p className="text-green-700 text-sm mt-1">
                  You save ₹{automaticDiscount.toFixed(2)} automatically!
                </p>
              </div>
            )}

            <div className="mb-6 bg-amber-50 border border-amber-200 rounded-xl p-5">
              <h3 className="text-xl font-bold text-amber-900 mb-4">
                Apply Coupon
              </h3>

              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => {
                    setCouponCode(e.target.value.toUpperCase());
                    setAppliedOffer(null);
                    setCouponDiscount(0);
                    setCouponMessage("");
                  }}
                  placeholder="Enter coupon code"
                  className="flex-1 border border-amber-300 rounded-lg p-3 uppercase"
                />

                <button
                  type="button"
                  onClick={applyCoupon}
                  disabled={offersLoading}
                  className="bg-amber-800 text-white px-6 py-3 rounded-lg font-semibold hover:bg-amber-900 disabled:opacity-50"
                >
                  {offersLoading ? "Loading..." : "Apply"}
                </button>
              </div>

              {offersLoading && (
                <p className="mt-3 text-sm text-gray-500">
                  Loading available offers...
                </p>
              )}

              {couponMessage && (
                <p
                  className={`mt-3 text-sm font-medium ${
                    appliedOffer ? "text-green-700" : "text-red-600"
                  }`}
                >
                  {couponMessage}
                </p>
              )}

              {appliedOffer && (
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-red-600 text-sm mt-2 underline"
                >
                  Remove Coupon
                </button>
              )}
            </div>

            <div className="mb-6 bg-gray-50 border rounded-xl p-5">
              <h3 className="font-bold text-amber-900 text-lg mb-4">
                Price Summary
              </h3>

              <div className="flex justify-between mb-3">
                <span>Order Amount</span>
                <span>₹{Number(orderAmount || 0).toFixed(2)}</span>
              </div>

              <div className="flex justify-between mb-3 text-green-700">
                <span>Discount (Best Offer)</span>
                <span>- ₹{discount.toFixed(2)}</span>
              </div>

              <div className="border-t pt-3 flex justify-between font-bold text-lg text-amber-900">
                <span>Final Amount</span>
                <span>₹{finalAmount.toFixed(2)}</span>
              </div>
            </div>

            <div className="mb-6">
              <label className="block mb-2 font-medium text-amber-900">
                Reference Image
              </label>

              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files[0];

                  if (file && file.size > 5 * 1024 * 1024) {
                    alert("Please upload an image smaller than 5MB");
                    e.target.value = "";
                    return;
                  }

                  setImageFile(file || null);
                }}
                className="w-full border border-amber-200 rounded-lg p-3"
              />

              {imageFile && (
                <p className="text-green-600 mt-2">
                  Selected: {imageFile.name}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-amber-800 text-white py-3 rounded-lg font-semibold hover:bg-amber-900 transition duration-300 disabled:opacity-50"
            >
              {loading ? "Submitting..." : "Submit Order Request"}
            </button>
          </form>
        </div>
      </section>

      <Footer />
    </>
  );
}

export default Orders;
