
import { useEffect, useState } from "react";

const API_URL =
  "https://script.google.com/macros/s/AKfycbwQsxgeF07naA26gfe0Uux_G6UrMa7G4a2rAzQ-elGVt8OsXcGJJoFF7mlCBspnWzAISw/exec";

function Admin() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);

  const [password, setPassword] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("Featured");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  // Offers
  const [offers, setOffers] = useState([]);
  const [loadingOffers, setLoadingOffers] = useState(false);
  const [savingOffer, setSavingOffer] = useState(false);

  const initialOffer = {
    title: "",
    type: "percentage",
    amount: "",
    description: "",
    coupon: "",
    minOrder: "",
    selectedProducts: [],
    startDate: "",
    endDate: "",
    active: true,
  };

  const [offerForm, setOfferForm] = useState(initialOffer);
  const [editingOfferId, setEditingOfferId] = useState(null);

  // Load Orders
  useEffect(() => {
    fetch(API_URL)
      .then((res) => res.json())
      .then((data) => setOrders(data.slice(1)))
      .catch((err) => console.error("Orders error:", err));
  }, []);

  // Load Products
  const loadProducts = async () => {
    setLoadingProducts(true);

    try {
      const res = await fetch(`${API_URL}?action=getProducts`);
      const data = await res.json();
      setProducts(data);
    } catch (err) {
      alert("Products load nahi ho paaye.");
      console.error(err);
    } finally {
      setLoadingProducts(false);
    }
  };

  // Load Offers from Google Sheets
  const loadOffers = async () => {
    setLoadingOffers(true);

    try {
      const res = await fetch(`${API_URL}?action=getOffers`);

      if (!res.ok) {
        throw new Error("Offers load nahi ho paaye.");
      }

      const data = await res.json();

      const normalizedOffers = (Array.isArray(data) ? data : []).map(
        (offer) => ({
          ...offer,
          amount: Number(offer.amount) || 0,
          minOrder: Number(offer.minOrder) || 0,
          active:
            offer.active === true ||
            String(offer.active).toLowerCase() === "true",
          selectedProducts: Array.isArray(offer.selectedProducts)
            ? offer.selectedProducts
            : [],
        })
      );

      setOffers(normalizedOffers);
    } catch (err) {
      console.error("Offers error:", err);
      alert("Offers load nahi ho paaye. Google Sheets connection check karo.");
    } finally {
      setLoadingOffers(false);
    }
  };

  // Load Products and Offers after Login
  useEffect(() => {
    if (isAuthenticated) {
      loadProducts();
      loadOffers();
    }
  }, [isAuthenticated]);

  // Common POST function
  const postData = async (payload) => {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: JSON.stringify(payload),
    });

    const result = await res.json();

    if (!result.success) {
      throw new Error(result.message || "Something went wrong.");
    }

    return result;
  };

  // Offer Form
  const updateOfferField = (field, value) => {
    setOfferForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const resetOfferForm = () => {
    setOfferForm({ ...initialOffer });
    setEditingOfferId(null);
  };

  // Add / Update Offer in Google Sheets
  const handleOfferSubmit = async (e) => {
    e.preventDefault();

    if (!offerForm.title.trim()) {
      alert("Offer title required hai.");
      return;
    }

    if (
      ["percentage", "flat", "combo"].includes(offerForm.type) &&
      !offerForm.amount
    ) {
      alert("Discount amount required hai.");
      return;
    }

    if (
      offerForm.type === "selected" &&
      offerForm.selectedProducts.length === 0
    ) {
      alert("Kam se kam ek product select karo.");
      return;
    }

    const isEditing = Boolean(editingOfferId);

    const offer = {
      ...offerForm,
      id: editingOfferId || `offer-${Date.now()}`,
      amount: Number(offerForm.amount) || 0,
      minOrder: Number(offerForm.minOrder) || 0,
      selectedProducts: offerForm.selectedProducts,
      active: Boolean(offerForm.active),
    };

    setSavingOffer(true);

    try {
      await postData({
        action: "offerSave",
        ...offer,
      });

      await loadOffers();

      resetOfferForm();

      alert(isEditing ? "Offer updated!" : "Offer added!");
    } catch (err) {
      console.error("Offer save error:", err);
      alert("Offer save nahi hua: " + err.message);
    } finally {
      setSavingOffer(false);
    }
  };

  // Edit Offer
  const editOffer = (offer) => {
    setEditingOfferId(offer.id);

    setOfferForm({
      ...initialOffer,
      ...offer,
      amount: String(offer.amount || ""),
      minOrder: String(offer.minOrder || ""),
      selectedProducts: Array.isArray(offer.selectedProducts)
        ? offer.selectedProducts
        : [],
    });

    document
      .getElementById("offer-manager")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  // Delete Offer from Google Sheets
  const deleteOffer = async (id) => {
    if (!window.confirm("Is offer ko delete karna hai?")) {
      return;
    }

    try {
      await postData({
        action: "offerDelete",
        id,
      });

      await loadOffers();

      if (editingOfferId === id) {
        resetOfferForm();
      }

      alert("Offer deleted!");
    } catch (err) {
      console.error("Offer delete error:", err);
      alert("Offer delete nahi hua: " + err.message);
    }
  };

  // Enable / Disable Offer in Google Sheets
  const toggleOffer = async (offer) => {
    try {
      await postData({
        action: "offerSave",
        ...offer,
        active: !offer.active,
      });

      await loadOffers();
    } catch (err) {
      console.error("Offer status error:", err);
      alert("Offer status update nahi hua: " + err.message);
    }
  };

  const totalOrders = orders.length;

  const pendingOrders = orders.filter(
    (order) => order[8] === "Pending"
  ).length;

  const completedOrders = orders.filter(
    (order) => order[8] === "Completed"
  ).length;

  const handleLogin = () => {
    if (password === "renuka123") {
      setIsAuthenticated(true);
    } else {
      alert("Wrong Password");
    }
  };

  // Product Form Reset
  const resetForm = () => {
    setTitle("");
    setPrice("");
    setCategory("Featured");
    setDescription("");
    setImage(null);
    setEditingId(null);

    const fileInput = document.getElementById("product-image");
    if (fileInput) fileInput.value = "";
  };

  const fileToBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  // Add / Update Product
  const handleProductSubmit = async (e) => {
    e.preventDefault();

    if (!title.trim() || !price.trim()) {
      alert("Product name aur price required hain.");
      return;
    }

    if (!editingId && !image) {
      alert("Please product image select karo.");
      return;
    }

    setSaving(true);

    try {
      const imageData = image ? await fileToBase64(image) : null;

      const payload = {
        action: editingId ? "productUpdate" : "productAdd",
        id: editingId,
        title,
        price,
        category,
        description,
        imageData,
      };

      await postData(payload);

      alert(editingId ? "Product updated!" : "Product added!");

      resetForm();
      await loadProducts();
    } catch (err) {
      console.error(err);
      alert("Error: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  // Edit Product
  const handleEdit = (product) => {
    setEditingId(product.id);
    setTitle(product.title);
    setPrice(product.price);
    setCategory(product.category);
    setDescription(product.description || "");
    setImage(null);

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Delete Product
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this product?")) {
      return;
    }

    try {
      await postData({
        action: "productDelete",
        id,
      });

      alert("Product deleted!");
      await loadProducts();
    } catch (err) {
      console.error(err);
      alert("Error: " + err.message);
    }
  };

  // Login Screen
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="bg-white p-8 rounded-xl shadow-lg w-96 max-w-[90%]">
          <h1 className="text-2xl font-bold mb-4">Admin Login</h1>

          <input
            type="password"
            placeholder="Enter Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleLogin()}
            className="w-full border p-3 rounded-lg mb-4"
          />

          <button
            onClick={handleLogin}
            className="w-full bg-amber-800 text-white py-3 rounded-lg"
          >
            Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-4 md:p-8">
      <h1 className="text-4xl font-bold mb-8">Admin Dashboard</h1>

      {/* Orders Dashboard */}
      <div className="grid md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl shadow">
          <h2 className="text-xl font-semibold">Total Orders</h2>
          <p className="text-4xl mt-3">{totalOrders}</p>
        </div>

        <div className="bg-yellow-100 p-6 rounded-xl shadow">
          <h2 className="text-xl font-semibold">Pending Orders</h2>
          <p className="text-4xl mt-3">{pendingOrders}</p>
        </div>

        <div className="bg-green-100 p-6 rounded-xl shadow">
          <h2 className="text-xl font-semibold">Completed Orders</h2>
          <p className="text-4xl mt-3">{completedOrders}</p>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="mt-10 bg-white rounded-xl shadow p-6 overflow-x-auto">
        <h2 className="text-2xl font-bold mb-4">Recent Orders</h2>

        <table className="w-full border-collapse min-w-[1100px]">
          <thead>
            <tr className="border-b bg-amber-50">
              <th className="text-left p-3">Name</th>
              <th className="text-left p-3">Phone</th>
              <th className="text-left p-3">Artwork</th>
              <th className="text-left p-3">Order Amount</th>
              <th className="text-left p-3">Coupon</th>
              <th className="text-left p-3">Offer</th>
              <th className="text-left p-3">Discount</th>
              <th className="text-left p-3">Final Amount</th>
              <th className="text-left p-3">Status</th>
            </tr>
          </thead>

          <tbody>
            {orders.length === 0 ? (
              <tr>
                <td colSpan="9" className="text-center p-6 text-gray-500">
                  No orders found.
                </td>
              </tr>
            ) : (
              orders.map((order, index) => (
                <tr key={index} className="border-b hover:bg-amber-50">
                  <td className="p-3">{order[1]}</td>
                  <td className="p-3">{order[2]}</td>
                  <td className="p-3">{order[5]}</td>

                  <td className="p-3">
                    {order[9] !== "" && order[9] != null
                      ? `₹${order[9]}`
                      : "—"}
                  </td>

                  <td className="p-3">{order[10] || "—"}</td>
                  <td className="p-3">{order[11] || "—"}</td>

                  <td className="p-3 text-green-700 font-medium">
                    {order[12] !== "" && order[12] != null
                      ? `₹${order[12]}`
                      : "—"}
                  </td>

                  <td className="p-3 font-bold text-amber-900">
                    {order[13] !== "" && order[13] != null
                      ? `₹${order[13]}`
                      : "—"}
                  </td>

                  <td className="p-3">
                    <span
                      className={`px-3 py-1 rounded-full text-sm ${
                        order[8] === "Completed"
                          ? "bg-green-100 text-green-700"
                          : "bg-yellow-100 text-yellow-700"
                      }`}
                    >
                      {order[8]}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Product Management */}
      <div className="mt-10 bg-white rounded-xl shadow p-6">
        <h2 className="text-2xl font-bold text-amber-900 mb-6">
          Product Management
        </h2>

        <form onSubmit={handleProductSubmit} className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="Product Name"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="border p-3 rounded-lg w-full"
              required
            />

            <input
              type="text"
              placeholder="Starting From ₹1,999"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="border p-3 rounded-lg w-full"
              required
            />

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="border p-3 rounded-lg w-full"
            >
              <option value="Featured">Featured Creations</option>
              <option value="Other">Other Creations</option>
            </select>

            <input
              id="product-image"
              type="file"
              accept="image/*"
              onChange={(e) => setImage(e.target.files[0] || null)}
              className="border p-3 rounded-lg w-full"
            />
          </div>

          <textarea
            placeholder="Product Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="border p-3 rounded-lg w-full"
            rows="3"
          />

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="bg-amber-800 text-white px-6 py-3 rounded-lg hover:bg-amber-900 disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Product"
                  : "Add Product"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="bg-gray-200 px-6 py-3 rounded-lg"
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </div>

      {/* OFFER MANAGEMENT */}
      <div
        id="offer-manager"
        className="mt-10 bg-white rounded-xl shadow p-6"
      >
        <h2 className="text-2xl font-bold text-amber-900 mb-2">
          Offer Management
        </h2>

        <p className="text-sm text-gray-500 mb-6">
          Create and manage discounts, coupons and special offers.
        </p>

        <form onSubmit={handleOfferSubmit} className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <input
              className="border p-3 rounded-lg w-full"
              placeholder="Offer title"
              value={offerForm.title}
              onChange={(e) => updateOfferField("title", e.target.value)}
              required
            />

            <select
              className="border p-3 rounded-lg w-full"
              value={offerForm.type}
              onChange={(e) => updateOfferField("type", e.target.value)}
            >
              <option value="percentage">Percentage Discount</option>
              <option value="flat">Flat Discount (₹)</option>
              <option value="selected">Selected Products Offer</option>
              <option value="combo">Combo / Buy 2 Get 1</option>
              <option value="first">First Order Discount</option>
              <option value="shipping">Free Shipping</option>
              <option value="festive">Festive / Limited Time Offer</option>
            </select>

            {!["shipping", "festive"].includes(offerForm.type) && (
              <input
                type="number"
                min="0"
                className="border p-3 rounded-lg w-full"
                placeholder={
                  offerForm.type === "percentage"
                    ? "Discount %"
                    : "Discount amount ₹ / value"
                }
                value={offerForm.amount}
                onChange={(e) => updateOfferField("amount", e.target.value)}
              />
            )}

            <input
              className="border p-3 rounded-lg w-full"
              placeholder="Coupon Code (optional)"
              value={offerForm.coupon}
              onChange={(e) =>
                updateOfferField("coupon", e.target.value.toUpperCase())
              }
            />

            <input
              type="number"
              min="0"
              className="border p-3 rounded-lg w-full"
              placeholder="Minimum Order Value ₹"
              value={offerForm.minOrder}
              onChange={(e) => updateOfferField("minOrder", e.target.value)}
            />

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Offer From Date
              </label>

              <input
                type="date"
                required
                className="border p-3 rounded-lg w-full"
                value={offerForm.startDate}
                onChange={(e) => updateOfferField("startDate", e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Offer Expiry Date (Valid Till)
              </label>

              <input
                type="date"
                required
                min={offerForm.startDate || undefined}
                className="border p-3 rounded-lg w-full"
                value={offerForm.endDate}
                onChange={(e) => updateOfferField("endDate", e.target.value)}
              />
            </div>
          </div>

          {offerForm.type === "selected" && (
            <div className="border rounded-lg p-4">
              <p className="font-semibold text-amber-900 mb-3">
                Select Products
              </p>

              <div className="grid sm:grid-cols-2 gap-3">
                {products.map((product) => (
                  <label
                    key={product.id}
                    className="flex items-center gap-2 text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={offerForm.selectedProducts.includes(product.id)}
                      onChange={(e) =>
                        updateOfferField(
                          "selectedProducts",
                          e.target.checked
                            ? [...offerForm.selectedProducts, product.id]
                            : offerForm.selectedProducts.filter(
                                (id) => id !== product.id
                              )
                        )
                      }
                    />

                    {product.title}
                  </label>
                ))}
              </div>

              {products.length === 0 && (
                <p className="text-sm text-gray-500">
                  No products available. Add products first.
                </p>
              )}
            </div>
          )}

          <textarea
            className="border p-3 rounded-lg w-full"
            rows="2"
            placeholder="Offer description and terms"
            value={offerForm.description}
            onChange={(e) =>
              updateOfferField("description", e.target.value)
            }
          />

          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={offerForm.active}
              onChange={(e) =>
                updateOfferField("active", e.target.checked)
              }
            />
            Offer Active
          </label>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={savingOffer}
              className="bg-amber-800 text-white px-6 py-3 rounded-lg disabled:opacity-50"
            >
              {savingOffer
                ? "Saving..."
                : editingOfferId
                  ? "Update Offer"
                  : "Add Offer"}
            </button>

            {editingOfferId && (
              <button
                type="button"
                onClick={resetOfferForm}
                className="bg-gray-200 px-6 py-3 rounded-lg"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Offers List */}
        <div className="mt-8 space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-lg">
              Your Offers ({offers.length})
            </h3>

            <button
              type="button"
              onClick={loadOffers}
              disabled={loadingOffers}
              className="text-amber-800 font-semibold disabled:opacity-50"
            >
              {loadingOffers ? "Loading..." : "Refresh"}
            </button>
          </div>

          {loadingOffers ? (
            <p className="text-gray-500 text-sm">Loading offers...</p>
          ) : offers.length === 0 ? (
            <p className="text-gray-500 text-sm">No offers added yet.</p>
          ) : (
            offers.map((offer) => (
              <div
                key={offer.id}
                className="border rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <strong>{offer.title}</strong>

                    <span
                      className={`text-xs px-2 py-1 rounded-full ${
                        offer.active
                          ? "bg-green-100 text-green-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {offer.active ? "Active" : "Inactive"}
                    </span>
                  </div>

                  <p className="text-sm text-gray-600 mt-1">
                    {offer.description || offer.type}
                    {offer.coupon && ` • Code: ${offer.coupon}`}
                    {offer.endDate && ` • Until ${offer.endDate}`}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => editOffer(offer)}
                    className="px-4 py-2 rounded-lg bg-amber-100 text-amber-900"
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => toggleOffer(offer)}
                    className="px-4 py-2 rounded-lg bg-gray-100"
                  >
                    {offer.active ? "Disable" : "Enable"}
                  </button>

                  <button
                    onClick={() => deleteOffer(offer.id)}
                    className="px-4 py-2 rounded-lg bg-red-100 text-red-700"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* All Products */}
      <div className="mt-10 bg-white rounded-xl shadow p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">All Products</h2>

          <button
            onClick={loadProducts}
            className="text-amber-800 font-semibold"
          >
            Refresh
          </button>
        </div>

        {loadingProducts ? (
          <p>Loading products...</p>
        ) : products.length === 0 ? (
          <p className="text-gray-500">No products added yet.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => (
              <div
                key={product.id}
                className="border rounded-xl overflow-hidden"
              >
                <img
                  src={product.image}
                  alt={product.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-52 object-cover"
                />

                <div className="p-4">
                  <h3 className="font-bold text-lg">{product.title}</h3>

                  <p className="text-green-700 font-semibold mt-1">
                    {product.price}
                  </p>

                  <p className="text-sm text-gray-500 mt-1">
                    {product.category}
                  </p>

                  <div className="flex gap-3 mt-4">
                    <button
                      onClick={() => handleEdit(product)}
                      className="flex-1 bg-amber-700 text-white py-2 rounded-lg"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => handleDelete(product.id)}
                      className="flex-1 bg-red-600 text-white py-2 rounded-lg"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Admin;
