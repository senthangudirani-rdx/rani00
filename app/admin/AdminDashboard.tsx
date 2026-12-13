
"use client";

import Image from 'next/image';
import { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient";
import SalesReports from "../components/SalesReports";
import OrdersManager from "../components/OrdersManager";
import FinanceDashboard from "../components/FinanceDashboard";
import StoreSettings from "../components/StoreSettings";
import WebsiteContentManager from "../components/WebsiteContentManager";
import ProductsManager from "../components/ProductsManager";
import AdminOverview from "../components/AdminOverview";
import AdminQuotations from "../components/AdminQuotations";
import { isAdministrator } from "../lib/admin-role";
import { useRouter } from "next/navigation";
type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  cost: number;
  moqIndia: string;
  moqExport: string;
  available: boolean;

photo_url?: string;

};

type Quote = {
  id: string;
  customer: string;
  product: string;
  quantity: string;
  status: string;
};

const menuItems = [
  ["Overview", "◫"],
  ["Products", "▦"],
  ["Categories", "▤"],
  ["Sourcing Range", "◈"],
  ["Website Content", "✎"],
  ["Pricing & MOQ", "₹"],
  ["Quotations", "▧"],
  ["Customers", "♙"],
  ["Orders", "▣"],
  ["Shipments", "➤"],
  ["Sample Requests", "◈"],
  ["Suppliers", "▥"],
  ["Finance", "?"],
  ["Cost & Profit", "₹"],
  ["Documents", "▤"],
  ["Reports", "▥"],
  ["Settings", "⚙"],
];

const currency = (n: number) =>
  "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

export default function AdminDashboard() {
  const router = useRouter();
  const [authLoading, setAuthLoading] = useState(true);
  const [tab, setTab] = useState("Overview");
  const [websiteDirty,setWebsiteDirty]=useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([
    { id: "RANI-Q-0001", customer: "Demo Customer", product: "Moringa Leaf Powder", quantity: "25 kg", status: "New" },
    { id: "RANI-Q-0002", customer: "Sample Buyer", product: "Natural Wood Ash Powder", quantity: "100 kg", status: "Under Review" },
  ]);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Product | null>(null);
  const [adding, setAdding] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [cost, setCost] = useState({ purchase: 0, manufacturing: 0, packaging: 0, freight: 0, other: 0, selling: 0 });
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function testConnection() {
      const { data, error } = await supabase
        .rpc("admin_products");

      if (error) {
        console.error("Supabase Error:", error.message);
      } else {


const liveProducts: Product[] = (data ?? []).map((item: Record<string, unknown>) => ({
  id: Number(item.id),
  name: String(item.name ?? ""),
  category: String(item.category ?? ""),
  price: Number(item.price ?? 0),
  cost: Number(item.cost ?? 0),
  moqIndia: String(item.moq ?? 1),
  moqExport: String(item.moq_export ?? 1),
  available: item.active === true,
  photo_url: String(item.photo_url ?? ""),
}));

setProducts(liveProducts);

      }
    }

    testConnection();
  }, []);
useEffect(() => {
  let active = true;

  async function checkLogin() {
    const { data, error } = await supabase.auth.getUser();

    if (!active) return;

    if (error || !data.user || !isAdministrator(data.user.id)) {
      router.replace("/login");
    } else {
      setAuthLoading(false);
    }
  }

  checkLogin();

  return () => {
    active = false;
  };
}, [router]);
  const totalCost =
    cost.purchase + cost.manufacturing + cost.packaging + cost.freight + cost.other;
  const profit = cost.selling - totalCost;
  const margin = cost.selling > 0 ? (profit / cost.selling) * 100 : 0;

 
function notify(text: string) {
  setMessage(text);
  window.alert(text);
}


 async function saveProduct(product: Product) {
  if (!product.name.trim()) {
    notify("Please enter a product name.");
    return;
  }

  const payload = {
    name: product.name.trim(),
    category: product.category,
    price: product.price,
    cost: product.cost,
    moq: product.moqIndia,
    moq_export: product.moqExport,
    available: product.available,
    active: product.available,

photo_url: product.photo_url || null,

  };

  const exists = products.some(
    (p) => p.id === product.id
  );

  const { data, error } = exists
    ? await supabase
        .from("products")
        .update(payload)
        .eq("id", product.id)
        .select("id")
        .single()
    : await supabase
        .from("products")
        .insert(payload)
        .select("id")
        .single();

  if (error) {
    notify("Save failed: " + error.message);
    return;
  }

  const savedProduct = {
    ...product,
    id: data.id,
  };

  setProducts((old) =>
    exists
      ? old.map((p) =>
          p.id === product.id ? savedProduct : p
        )
      : [...old, savedProduct]
  );

  setEditing(null);
  setAdding(false);
  notify("Product saved successfully.");
}

  const filtered = products.filter((p) =>
    `${p.name} ${p.category}`.toLowerCase().includes(search.toLowerCase())
  );

if (authLoading) {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f6f8f5",
        color: "#245c43",
        fontSize: "18px",
        fontWeight: 600,
      }}
    >
      Checking admin login...
    </div>
  );
}

  return (
    <div className="admin-shell">
      <style>{`
        .admin-shell {
          --ag: #245c43;
          --ad: #183f2e;
          --ab: #f6f8f5;
          --aline: #e1e8e0;
          display: flex;
          min-height: 100vh;
          background: var(--ab);
          color: #26332c;
          font-family: Arial, sans-serif;
        }
        .admin-shell * { box-sizing: border-box; }
        .admin-sidebar {
          width: 250px;
          flex-shrink: 0;
          background: var(--ad);
          color: white;
          padding: 22px 14px;
          min-height: 100vh;
        }
        .admin-brand {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 5px 10px 25px;
          border-bottom: 1px solid #ffffff25;
          margin-bottom: 15px;
        }
        .admin-brand img {
          width: 55px;
          height: 55px;
          object-fit: contain;
          background: white;
          border-radius: 8px;
        }
        .admin-brand strong { display: block; font-size: 15px; }
        .admin-brand small { font-size: 11px; color: #c5d8ca; }
        .admin-menu { display: grid; gap: 4px; }
        .admin-menu button {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 12px;
          text-align: left;
          padding: 12px 14px;
          border: 0;
          border-radius: 8px;
          background: transparent;
          color: #d5e3d7;
          font-size: 13px;
          cursor: pointer;
        }
        .admin-menu button:hover, .admin-menu button.selected {
          background: #ffffff1e;
          color: white;
        }
        .admin-menu button span { width: 20px; font-size: 17px; }
        .admin-main { flex: 1; min-width: 0; }
        .admin-topbar {
          background: white;
          border-bottom: 1px solid var(--aline);
          padding: 20px 28px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
        }
        .admin-topbar h1 { font-size: 23px; margin: 0; color: var(--ad); }
        .admin-topbar p { font-size: 12px; margin-top: 4px; }
        .admin-content { padding: 28px; max-width: 1500px; margin: auto; }
        .admin-badge {
          background: #fff2d9;
          color: #825b12;
          border-radius: 20px;
          padding: 7px 12px;
          font-size: 11px;
          font-weight: 700;
        }
        .admin-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 18px;
          margin-bottom: 25px;
        }
        .admin-card {
          background: white;
          border: 1px solid var(--aline);
          border-radius: 13px;
          padding: 22px;
        }
        .admin-stat-label { font-size: 12px; color: #65736a; }
        .admin-stat-value { font-size: 30px; color: var(--ag); font-weight: 800; margin: 12px 0 5px; }
        .admin-stat-note { font-size: 11px; color: #7b897e; }
        .admin-panel {
          background: white;
          border: 1px solid var(--aline);
          border-radius: 13px;
          padding: 23px;
          margin-bottom: 22px;
          overflow-x: auto;
        }
        .admin-panel h2 { font-size: 19px; margin-bottom: 18px; }
        .admin-panel h3 { font-size: 15px; margin-bottom: 12px; }
        .admin-toolbar {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }
        .admin-btn {
          border: 1px solid var(--ag);
          background: var(--ag);
          color: white;
          padding: 10px 16px;
          border-radius: 7px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }
        .admin-btn.secondary { background: white; color: var(--ag); }
        .admin-btn.danger { background: #fff1f1; color: #a12626; border-color: #e7baba; }
        .admin-input, .admin-select {
          border: 1px solid var(--aline);
          border-radius: 7px;
          padding: 10px;
          background: white;
          color: #26332c;
          width: 100%;
          font-size: 13px;
        }
        .admin-search { max-width: 290px; }
        .admin-table { width: 100%; border-collapse: collapse; min-width: 650px; font-size: 12px; }
        .admin-table th {
          text-align: left;
          padding: 13px 12px;
          background: #f2f6f1;
          color: var(--ad);
        }
        .admin-table td { padding: 13px 12px; border-bottom: 1px solid var(--aline); }
        .admin-table button { margin-right: 5px; }
        .admin-status {
          display: inline-block;
          padding: 5px 9px;
          border-radius: 20px;
          background: #e8f0e5;
          color: var(--ag);
          font-size: 11px;
        }
        .admin-quick {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
        }
        .admin-quick button {
          background: #f4f8f3;
          border: 1px solid var(--aline);
          padding: 20px;
          border-radius: 10px;
          text-align: left;
          cursor: pointer;
          color: var(--ag);
          font-weight: 700;
        }
        .admin-quick button:hover { border-color: var(--ag); }
        .admin-form-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 15px;
        }
        .admin-field { display: grid; gap: 7px; font-size: 12px; font-weight: 700; }
        .admin-field.full { grid-column: 1 / -1; }
        .admin-modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 200;
          background: #0b2016bb;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 15px;
        }
        .admin-modal {
          width: min(650px, 100%);
          max-height: 90vh;
          overflow-y: auto;
          padding: 25px;
          border-radius: 14px;
          background: white;
        }
        .admin-modal h2 { font-size: 22px; margin-bottom: 18px; }
        .admin-modal-actions { display: flex; gap: 10px; margin-top: 20px; }
        .admin-notice {
          background: #fff8e8;
          border: 1px solid #efdfb6;
          padding: 14px;
          border-radius: 8px;
          font-size: 12px;
          color: #795e1d;
          margin-bottom: 20px;
        }
        .admin-profit {
          font-size: 32px;
          font-weight: 800;
          color: var(--ag);
        }
        .admin-profit.negative { color: #bb3434; }
        .admin-mobile-toggle { display: none; }
        .admin-empty { padding: 30px; text-align: center; color: #65736a; }
        .admin-feedback {
          background: #e8f0e5;
          color: #245c43;
          padding: 12px 16px;
          border-radius: 8px;
          margin-bottom: 20px;
          font-size: 12px;
        }
        @media (max-width: 1050px) {
          .admin-grid { grid-template-columns: repeat(2, 1fr); }
          .admin-quick { grid-template-columns: repeat(2, 1fr); }
        }
        @media (max-width: 760px) {
          .admin-sidebar {
            display: none;
            position: fixed;
            inset: 0 auto 0 0;
            z-index: 100;
            overflow-y: auto;
            box-shadow: 5px 0 30px #0003;
          }
          .admin-sidebar.open { display: block; }
          .admin-mobile-toggle { display: block; }
          .admin-topbar { padding: 15px; }
          .admin-content { padding: 15px; }
          .admin-grid { gap: 10px; }
          .admin-card { padding: 15px; }
          .admin-stat-value { font-size: 24px; }
          .admin-panel { padding: 15px; }
          .admin-form-grid { grid-template-columns: 1fr; }
          .admin-quick { grid-template-columns: 1fr; }
        }
      `}</style>

      <aside className={`admin-sidebar ${mobileMenu ? "open" : ""}`}>
        <div className="admin-brand">
          <Image width={96} height={96} src="/rani-logo.png" alt="RANI Logo" />
          <div>
            <strong>RANI LOGISTICS</strong>
            <small>Administration</small>
          </div>
        </div>

        <nav className="admin-menu">
          {menuItems.map(([name, icon]) => (
            <button
              key={name}
              className={tab === name ? "selected" : ""}
              onClick={() => {
                if(name===tab)return;
                if(websiteDirty && !window.confirm("Discard unsaved website content edits?"))return;
                setWebsiteDirty(false);setTab(name);
                setMobileMenu(false);
                setMessage("");
              }}
            >
              <span>{icon}</span>{name}
            </button>
          ))}
          <button onClick={() => router.push("/")}>
            <span>↗</span>View Website
          </button>
          <button onClick={async () => {
            const { error } = await supabase.auth.signOut();
            if (error) { setMessage("Logout failed. Please try again."); return; }
            router.replace("/login");
            router.refresh();
          }}>Sign Out</button>
        </nav>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button
              className="admin-btn secondary admin-mobile-toggle"
              onClick={() => setMobileMenu(!mobileMenu)}
            >
              ☰ Menu
            </button>
            <div>
              <h1>{tab}</h1>
              <p>RANI Logistics Management Console</p>
            </div>
          </div>
          <span className="admin-badge">ADMINISTRATOR</span>
        </header>

        <main className="admin-content">
          <div className="admin-notice">
            Product and quotation data are stored in Supabase. Modules marked
            as previews are not connected yet. Live payments are disabled.
          </div>

          {message && <div className="admin-feedback">{message}</div>}

          {tab === "Overview" && <AdminOverview />}
          {tab === "Overview Demo" && (
            <>
              <div className="admin-grid">
                {[
                  ["Total Products", String(products.length), "Sample catalogue"],
                  ["Quotations", String(quotes.length), "Demo requests only"],
                  ["Customer Orders", "0", "No live orders connected"],
                  ["Active Shipments", "0", "No live shipments connected"],
                ].map(([label, value, note]) => (
                  <div className="admin-card" key={label}>
                    <div className="admin-stat-label">{label}</div>
                    <div className="admin-stat-value">{value}</div>
                    <div className="admin-stat-note">{note}</div>
                  </div>
                ))}
              </div>

              <div className="admin-panel">
                <h2>Quick Management</h2>
                <div className="admin-quick">
                  {["Products", "Pricing & MOQ", "Quotations", "Orders", "Shipments", "Cost & Profit"].map((item) => (
                    <button key={item} onClick={() => setTab(item)}>
                      {item} →
                    </button>
                  ))}
                </div>
              </div>

              <div className="admin-panel">
                <h2>Recent Demo Quotations</h2>
                <table className="admin-table">
                  <thead><tr><th>Reference</th><th>Customer</th><th>Product</th><th>Status</th></tr></thead>
                  <tbody>
                    {quotes.map((q) => (
                      <tr key={q.id}>
                        <td>{q.id}</td>
                        <td>{q.customer}</td>
                        <td>{q.product}</td>
                        <td><span className="admin-status">{q.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {(tab === "Products" || tab === "Pricing & MOQ") && <ProductsManager />}
          {tab === "Products Demo" && (
            <div className="admin-panel">
              <div className="admin-toolbar">
                <div>
                  <h2>{tab === "Products Demo" ? "Product Management" : "Product Pricing & MOQ"}</h2>
                  <p style={{ fontSize: 12 }}>Manage sample products and illustrative settings.</p>
                </div>
                <button
                  className="admin-btn"
                  onClick={() => {
                    setAdding(true);
                    setEditing({
                      id: Date.now(),
                      name: "",
                      category: "Agriculture",
                      price: 0,
                      cost: 0,
                      moqIndia: "",
                      moqExport: "",
                      available: true,
                    });
                  }}
                >
                  + Add Product
                </button>
              </div>

              <input
                className="admin-input admin-search"
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <div style={{ overflowX: "auto", marginTop: 20 }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>India MOQ</th>
                      <th>Export MOQ</th>
                      <th>Availability</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((p) => (
                      <tr key={p.id}>
                        <td><strong>{p.name}</strong></td>
                        
<td>
  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
    {p.photo_url && (
      <Image unoptimized width={60} height={60}
        src={p.photo_url}
        alt={p.name}
        style={{
          width: "60px",
          height: "60px",
          objectFit: "cover",
          borderRadius: "6px",
        }}
      />
    )}
    <strong>{p.name}</strong>
  </div>
</td>

                        <td>{p.price ? currency(p.price) : "Quote Only"}</td>
                        <td>{p.moqIndia}</td>
                        <td>{p.moqExport}</td>
                        <td>
                          <span className="admin-status">
                            {p.available ? "Available" : "Unavailable"}
                          </span>
                        </td>
                        <td>
                          <button className="admin-btn secondary" onClick={() => { setEditing({ ...p }); setAdding(false); }}>
                            Edit
                          </button>
                          <button
                            className="admin-btn danger"
                        onClick={async () => {
  if (!window.confirm("Delete this product?")) {
    return;
  }

  const { data, error } = await supabase
    .from("products")
    .delete()
    .eq("id", p.id)
    .select("id");

  if (error || !data?.length) {
    notify(error?.message || "Delete failed.");
    return;
  }

  setProducts((old) =>
    old.filter((item) => item.id !== p.id)
  );

  notify("Product deleted successfully.");
}}

                        >
                           Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "Quotations" && <AdminQuotations />}

          {tab === "Quotation Demo" && (
            <div className="admin-panel">
              <h2>Quotation Management</h2>
              <p style={{ fontSize: 12, marginBottom: 20 }}>Sample requests for testing the quotation workflow.</p>
              <table className="admin-table">
                <thead>
                  <tr><th>Reference</th><th>Customer</th><th>Product</th><th>Quantity</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {quotes.map((q) => (
                    <tr key={q.id}>
                      <td>{q.id}</td>
                      <td>{q.customer}</td>
                      <td>{q.product}</td>
                      <td>{q.quantity}</td>
                      <td>
                        <select
                          className="admin-select"
                          value={q.status}
                          onChange={(e) =>
                            setQuotes((old) => old.map((item) =>
                              item.id === q.id ? { ...item, status: e.target.value } : item
                            ))
                          }
                        >
                          {["New", "Under Review", "Quotation Sent", "Negotiation", "Accepted", "Rejected", "Converted to Order"].map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "Orders" && <OrdersManager />}
          {tab === "Finance" && <FinanceDashboard />}
          {tab === "Reports" && <SalesReports />}
          {tab === "Settings" && <StoreSettings />}
          {tab === "Cost & Profit" && (
            <div className="admin-panel">
              <h2>Cost & Profit Calculator</h2>
              <p style={{ fontSize: 12, marginBottom: 20 }}>
                Enter costs and selling revenue for the same order or quantity.
                Values are illustrative and are not stored.
              </p>

              <div className="admin-form-grid">
                {([
                  ["purchase", "Purchase Cost"],
                  ["manufacturing", "Manufacturing Cost"],
                  ["packaging", "Packaging Cost"],
                  ["freight", "Freight Cost"],
                  ["other", "Other Costs"],
                  ["selling", "Total Selling Revenue"],
                ] as const).map(([key, label]) => (
                  <label className="admin-field" key={key}>
                    {label} (₹)
                    <input
                      className="admin-input"
                      type="number"
                      min="0"
                      step="0.01"
                      value={cost[key]}
                      onChange={(e) =>
                        setCost((old) => ({
                          ...old,
                          [key]: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                    />
                  </label>
                ))}
              </div>

              <div className="admin-grid" style={{ marginTop: 25 }}>
                <div className="admin-card">
                  <div className="admin-stat-label">Total Cost</div>
                  <div className="admin-stat-value">{currency(totalCost)}</div>
                </div>
                <div className="admin-card">
                  <div className="admin-stat-label">Revenue</div>
                  <div className="admin-stat-value">{currency(cost.selling)}</div>
                </div>
                <div className="admin-card">
                  <div className="admin-stat-label">Estimated Profit / Loss</div>
                  <div className={`admin-profit ${profit < 0 ? "negative" : ""}`}>
                    {currency(profit)}
                  </div>
                </div>
                <div className="admin-card">
                  <div className="admin-stat-label">Profit Margin</div>
                  <div className="admin-stat-value">{margin.toFixed(1)}%</div>
                </div>
              </div>
              <p style={{ fontSize: 12 }}>
                Simplified calculation before taxes and other unlisted expenses.
              </p>
            </div>
          )}

          {["Website Content","Categories","Sourcing Range"].includes(tab) && <WebsiteContentManager onDirtyChange={setWebsiteDirty} key={tab} initialSection={tab === "Categories" ? "categories" : tab === "Sourcing Range" ? "sourcing" : "texts"}/> }

          {["Customers", "Shipments", "Sample Requests", "Suppliers", "Documents"].includes(tab) && (
            <div className="admin-panel">
              <h2>{tab}</h2>
              <div className="admin-empty">
                <h3>{tab} Module Preview</h3>
                <p style={{ marginTop: 12 }}>
                  This section is reserved for secure {tab.toLowerCase()} management.
                  Live data and management functions will be developed in the next stages.
                </p>
              </div>
            </div>
          )}
        </main>
      </div>

      {editing && (
        <div className="admin-modal-backdrop" onClick={() => setEditing(null)}>
          <form
            className="admin-modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              saveProduct(editing);
            }}
          >
            <h2>{adding ? "Add Product" : "Edit Product"}</h2>
            <div className="admin-form-grid">
              <label className="admin-field full">
                Product Name
                <input
                  className="admin-input"
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                />
              </label>

              <label className="admin-field">
                Category
                <select
                  className="admin-select"
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                >
                  {["Agriculture", "Natural", "Personal Care", "Home Cleaning"].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>

              <label className="admin-field">
                Availability
                <select
                  className="admin-select"
                  value={editing.available ? "yes" : "no"}
                  onChange={(e) => setEditing({ ...editing, available: e.target.value === "yes" })}
                >
                  <option value="yes">Available</option>
                  <option value="no">Unavailable</option>
                </select>
              </label>

              <label className="admin-field">
                Selling Price (₹, 0 = Quote Only)
                <input
                  className="admin-input"
                  type="number"
                  min="0"
                  value={editing.price}
                  onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) || 0 })}
                />
              </label>

              <label className="admin-field">
                Internal Cost (₹)
                <input
                  className="admin-input"
                  type="number"
                  min="0"
                  value={editing.cost}
                  onChange={(e) => setEditing({ ...editing, cost: Number(e.target.value) || 0 })}
                />
              </label>

              <label className="admin-field">
                India MOQ
                <input
                  className="admin-input"
                  value={editing.moqIndia}
                  onChange={(e) => setEditing({ ...editing, moqIndia: e.target.value })}
                />
              </label>

              <label className="admin-field">
                Export MOQ
                <input
                  className="admin-input"
                  value={editing.moqExport}
                  onChange={(e) => setEditing({ ...editing, moqExport: e.target.value })}
                />
              </label>
              
<div className="admin-field full">
  <label htmlFor="product-photo">Product Photo</label>
  <input
    id="product-photo"
    className="admin-input"
    type="file"
    accept="image/jpeg,image/png,image/webp"
    onChange={async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;

      if (file.size > 5 * 1024 * 1024) {
        notify("Image must be under 5 MB.");
        return;
      }

      const filePath = `products/${crypto.randomUUID()}-${file.name}`;
      const { error } = await supabase.storage
        .from("products-image")
        .upload(filePath, file);

      if (error) {
        notify("Upload failed: " + error.message);
        return;
      }

      const { data } = supabase.storage
        .from("products-image")
        .getPublicUrl(filePath);

      setEditing((current) =>
        current
          ? { ...current, photo_url: data.publicUrl }
          : current
      );

      notify("Photo uploaded. Click Save Product.");
    }}
  />
</div>

            </div>

            <div className="admin-modal-actions">
              <button type="submit" className="admin-btn">Save Product</button>
              <button type="button" className="admin-btn secondary" onClick={() => setEditing(null)}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}


