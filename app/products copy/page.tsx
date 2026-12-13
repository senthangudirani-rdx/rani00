
"use client";

import Image from 'next/image';
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

type Product = {
  id: number;
  name: string;
  category: string | null;
  description: string | null;
  price: number | null;
  photo_url: string | null;
  unit: string | null;
};

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProducts() {
      const { data, error } = await supabase
        .from("products")
        .select(
          "id,name,category,description,price,photo_url,unit"
        )
        .eq("active", true)
        .order("id", { ascending: false });

      if (error) {
        setError(error.message);
      } else {
        setProducts(data ?? []);
      }

      setLoading(false);
    }

    loadProducts();
  }, []);

  function isAgricultural(category: string | null) {
    const value = (category ?? "").toLowerCase();

    return (
      value.includes("agri") ||
      value.includes("vegetable") ||
      value.includes("fresh produce")
    );
  }

  return (
    <main className="min-h-screen bg-[#FAF7F0] p-6">
      <h1 className="text-3xl font-bold text-green-900">
        RANI Products
      </h1>

      <p className="mt-2 text-gray-600">
        Explore our agricultural and natural products.
      </p>

      {loading && <p className="mt-6">Loading products...</p>}

      {error && (
        <p className="mt-6 text-red-600">
          Unable to load products: {error}
        </p>
      )}

      {!loading && !error && products.length === 0 && (
        <p className="mt-6">No products available.</p>
      )}

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((product) => {
          const agricultural = isAgricultural(product.category);

          return (
            <div
              key={product.id}
              className="overflow-hidden rounded-xl bg-white p-5 shadow-sm"
            >
              {product.photo_url && (
                <Image unoptimized width={640} height={384}
                  src={product.photo_url}
                  alt={product.name}
                  className="h-48 w-full rounded-lg object-contain"
                />
              )}

              <h2 className="mt-4 text-xl font-semibold">
                {product.name}
              </h2>

              <p className="mt-2 text-sm text-gray-600">
                {product.description}
              </p>

              {agricultural ? (
                <p className="mt-4 font-semibold text-green-800">
                  Request Quotation
                </p>
              ) : (
                <p className="mt-4 text-lg font-bold text-green-800">
                  {product.price != null
                    ? `₹${product.price}`
                    : "Price on request"}
                  {product.unit ? ` / ${product.unit}` : ""}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </main>
  );
}
