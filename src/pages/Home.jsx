
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";

const API_URL =
  "https://script.google.com/macros/s/AKfycbwQsxgeF07naA26gfe0Uux_G6UrMa7G4a2rAzQ-elGVt8OsXcGJJoFF7mlCBspnWzAISw/exec";

function Home() {
  const [offers, setOffers] = useState([]);

  useEffect(() => {
    const loadOffers = async () => {
      try {
        const response = await fetch(`${API_URL}?action=getOffers`);
        const data = await response.json();

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const activeOffers = data.filter((offer) => {
          const startDate = offer.startDate
            ? new Date(offer.startDate)
            : null;

          const endDate = offer.endDate
            ? new Date(offer.endDate)
            : null;

          if (startDate) startDate.setHours(0, 0, 0, 0);
          if (endDate) endDate.setHours(23, 59, 59, 999);

          return (
            offer.active === true &&
            (!startDate || startDate <= today) &&
            (!endDate || endDate >= today)
          );
        });

        setOffers(activeOffers);
      } catch (error) {
        console.error("Offers loading error:", error);
        setOffers([]);
      }
    };

    loadOffers();
  }, []);

  const offerHeadline = (offer) => {
    if (offer.type === "percentage")
      return `${offer.amount}% OFF`;

    if (offer.type === "flat")
      return `FLAT ₹${offer.amount} OFF`;

    if (offer.type === "combo")
      return offer.amount
        ? `COMBO DEAL • ${offer.amount}`
        : "COMBO OFFER";

    if (offer.type === "selected")
      return "SELECTED PRODUCTS";

    if (offer.type === "first")
      return "FIRST ORDER SPECIAL";

    if (offer.type === "shipping")
      return "FREE SHIPPING";

    if (offer.type === "festive")
      return "FESTIVE SPECIAL";

    return "SPECIAL OFFER";
  };

  const formatDate = (date) => {
    if (!date) return "Not specified";

    const parsedDate = new Date(date);

    if (isNaN(parsedDate.getTime())) return "Not specified";

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <>
      <Navbar />

      {/* HERO SECTION */}
      <section
        className="min-h-screen bg-cover bg-center flex items-center justify-center"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1513364776144-60967b0f800f?q=80&w=1600')",
        }}
      >
        <div className="bg-black/40 w-full min-h-screen flex items-center justify-center">
          <div className="text-center px-6">
            <h1 className="text-6xl md:text-8xl font-bold text-white">
              Renuka Handmade
            </h1>

            <p className="mt-4 text-xl md:text-2xl text-white max-w-2xl mx-auto">
              Inspired by Art, Crafted by Hand, Made with Heart
            </p>

            <div className="mt-10 flex gap-4 justify-center flex-wrap">
              <Link
                to="/gallery"
                className="bg-white text-amber-900 px-6 py-3 rounded-lg font-semibold hover:scale-105 transition duration-300"
              >
                View Gallery
              </Link>

              <Link
                to="/orders"
                className="border border-white text-white px-6 py-3 rounded-lg hover:bg-white hover:text-amber-900 transition duration-300"
              >
                Order Now
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED CREATIONS */}
      <section className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="text-4xl font-bold text-center text-amber-900">
            Featured Creations
          </h2>

          <p className="text-center text-amber-700 mt-3">
            Handmade artwork crafted with creativity and care.
          </p>

          <div className="grid md:grid-cols-3 gap-8 mt-12">
            <div className="bg-amber-50 rounded-xl overflow-hidden shadow-md hover:shadow-xl hover:-translate-y-2 transition duration-300">
              <img
                src="https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?q=80&w=800"
                alt="Artwork"
                className="w-full h-64 object-cover"
              />
              <div className="p-5">
                <h3 className="text-xl font-semibold text-amber-900">
                  Handmade Painting
                </h3>
                <p className="text-amber-700 mt-2">Made on Request</p>
              </div>
            </div>

            <div className="bg-amber-50 rounded-xl overflow-hidden shadow-md hover:shadow-xl hover:-translate-y-2 transition duration-300">
              <img
                src="https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?q=80&w=800"
                alt="Artwork"
                className="w-full h-64 object-cover"
              />
              <div className="p-5">
                <h3 className="text-xl font-semibold text-amber-900">
                  Decorative Art
                </h3>
                <p className="text-amber-700 mt-2">
                  Custom Order Available
                </p>
              </div>
            </div>

            <div className="bg-amber-50 rounded-xl overflow-hidden shadow-md hover:shadow-xl hover:-translate-y-2 transition duration-300">
              <img
                src="https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=800"
                alt="Artwork"
                className="w-full h-64 object-cover"
              />
              <div className="p-5">
                <h3 className="text-xl font-semibold text-amber-900">
                  Pearl & Stone Art
                </h3>
                <p className="text-amber-700 mt-2">Made on Request</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SPECIAL OFFERS SECTION */}
      {offers.length > 0 && (
        <section className="py-20 bg-gradient-to-br from-amber-900 via-amber-800 to-yellow-900 text-white">
          <div className="max-w-6xl mx-auto px-6">
            <div className="text-center mb-12">
              <p className="uppercase tracking-[0.3em] text-amber-200 text-sm">
                A little something for you
              </p>

              <h2 className="text-4xl md:text-5xl font-bold mt-3">
                Special Offers
              </h2>

              <p className="text-amber-100 mt-3">
                Beautiful handmade art, with special prices.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {offers.map((offer) => (
                <article
                  key={offer.id}
                  className="bg-white text-amber-950 rounded-2xl p-6 shadow-xl border border-amber-200/60 hover:-translate-y-2 transition duration-300"
                >
                  <p className="text-xs uppercase tracking-widest text-amber-700 font-semibold">
                    Limited Time Offer
                  </p>

                  <h3 className="text-3xl font-extrabold mt-3">
                    {offerHeadline(offer)}
                  </h3>

                  <p className="font-semibold text-lg mt-3">
                    {offer.title}
                  </p>

                  {offer.description && (
                    <p className="text-sm text-gray-600 mt-2">
                      {offer.description}
                    </p>
                  )}

                  {offer.minOrder > 0 && (
                    <p className="text-sm mt-3 font-medium">
                      On orders above ₹{offer.minOrder}
                    </p>
                  )}

                  {offer.coupon && (
                    <div className="mt-4 border-2 border-dashed border-amber-500 rounded-lg p-3 text-center">
                      <span className="text-xs text-gray-500">
                        USE COUPON CODE
                      </span>
                      <p className="font-bold tracking-widest text-lg">
                        {offer.coupon}
                      </p>
                    </div>
                  )}

                  <div className="mt-5 bg-amber-50 rounded-lg p-4 text-sm">
                    <p className="font-semibold text-amber-900 mb-2">
                      Offer Validity
                    </p>

                    <div className="flex justify-between gap-2">
                      <span className="text-gray-600">From:</span>
                      <span className="font-semibold">
                        {formatDate(offer.startDate)}
                      </span>
                    </div>

                    <div className="flex justify-between gap-2 mt-2">
                      <span className="text-gray-600">Expires:</span>
                      <span className="font-semibold text-red-700">
                        {formatDate(offer.endDate)}
                      </span>
                    </div>
                  </div>

                  <Link
                    to="/orders"
                    className="inline-block w-full text-center mt-5 bg-amber-800 hover:bg-amber-900 text-white px-5 py-3 rounded-lg font-semibold transition duration-300"
                  >
                    Shop Offer
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* MEET THE ARTIST */}
      <section className="py-20 bg-amber-50">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <img
                src="/images/renuka.jpeg"
                alt="Artist"
                className="rounded-2xl shadow-lg w-full"
              />
            </div>

            <div>
              <h2 className="text-4xl font-bold text-amber-900">
                Meet the Artist
              </h2>

              <p className="mt-6 text-lg text-amber-700 leading-relaxed">
                Hi, I'm Renuka, a passionate artist who loves transforming
                simple ideas into meaningful handmade creations. From
                detailed paintings to decorative art pieces, every
                creation is crafted with patience, creativity, and
                attention to detail.
              </p>

              <p className="mt-4 text-lg text-amber-700 leading-relaxed">
                Renuka Handmade is a space where art, creativity, and
                craftsmanship come together to create beautiful
                personalized pieces.
              </p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
}

export default Home;
