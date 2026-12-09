
import { useEffect, useState } from "react";

const API_URL =
  "https://script.google.com/macros/s/AKfycbwQsxgeF07naA26gfe0Uux_G6UrMa7G4a2rAzQ-elGVt8OsXcGJJoFF7mlCBspnWzAISw/exec";

function Admin() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);

  const [password, setPassword] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("Featured");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const [loadingProducts, setLoadingProducts] = useState(false);

  useEffect(() => {
    fetch(API_URL)
      .then((res) => res.json())
      .then((data) => setOrders(data.slice(1)))
      .catch((err) => console.error("Orders error:", err));
  }, []);

  const loadProducts = async () => {
    setLoadingProducts(true);

    try {
      const res = await fetch(`${API_URL}?action=getProducts`);
      const data = await res.json();
      setProducts(data);
    } catch (err) {
      alert("Products load nahi ho paaye. Please refresh.");
      console.error(err);
    } finally {
      setLoadingProducts(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadProducts();
    }
  }, [isAuthenticated]);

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

      const res = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8",
        },
        body: JSON.stringify(payload),
      });

      const result = await res.json();

      if (!result.success) {
        throw new Error(result.message || "Product save failed");
      }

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

  const handleEdit = (product) => {
    setEditingId(product.id);
    setTitle(product.title);
    setPrice(product.price);
    setCategory(product.category);
    setDescription(product.description || "");
    setImage(null);

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this product?")) {
      return;
    }

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8",
        },
        body: JSON.stringify({
          action: "productDelete",
          id,
        }),
      });

      const result = await res.json();

      if (!result.success) {
        throw new Error(result.message || "Delete failed");
      }

      alert("Product deleted!");
      await loadProducts();
    } catch (err) {
      console.error(err);
      alert("Error: " + err.message);
    }
  };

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

        <table className="w-full border-collapse min-w-[500px]">
          <thead>
            <tr className="border-b">
              <th className="text-left p-3">Name</th>
              <th className="text-left p-3">Artwork</th>
              <th className="text-left p-3">Status</th>
            </tr>
          </thead>

          <tbody>
            {orders.map((order, index) => (
              <tr key={index} className="border-b">
                <td className="p-3">{order[1]}</td>
                <td className="p-3">{order[5]}</td>
                <td className="p-3">{order[8]}</td>
              </tr>
            ))}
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

      {/* Existing Products */}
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
