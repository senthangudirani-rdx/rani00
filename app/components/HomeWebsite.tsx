
"use client";

import Image from 'next/image';
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Catalogue from "./Catalogue";
import QuotationForm from "./QuotationForm";



import {useWebsiteContent} from "./WebsiteContentProvider";
import {type SiteContent} from "../lib/site-content";

function ProductPhoto({
  file,
  name,
}: {
  file: string;
  name: string;
}) {
  const [failed, setFailed] = useState("");

  return (
    <div className="photo-frame">
      {failed === file || !file ? (
        <div className="photo-placeholder">
          <strong>{name}</strong>
          <small>Product photograph pending</small>
        </div>
      ) : (
        <Image unoptimized={!file.startsWith("/products/")} width={720} height={540}
          src={file}
          alt={name}
          loading="lazy"
          onError={() => setFailed(file)}
        />
      )}
    </div>
  );
}

export default function HomeWebsite({content:preview}:{content?:SiteContent}) {
  const published=useWebsiteContent();
  const content=preview??published;
  const {texts,sections}=content;
  const products=content.sourcing.filter(item=>item.visible);
  const categories=content.categories.filter(item=>item.visible);
  const services=content.services.filter(item=>item.visible);
  const dialogRef=useRef<HTMLElement|null>(null);
  const [menu, setMenu] = useState(false);
  const [market, setMarket] = useState("International");
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState("");
  const [selected, setSelected] = useState("");
  const [accountType, setAccountType] = useState("Individual");
  const [contactPreview, setContactPreview] = useState(false);

  const filtered = products.filter(
    (product) =>
      (category === "All" || product.category === category) &&
      product.name.toLowerCase().includes(search.toLowerCase())
  );

  const activeProduct = products.find(
    (product) => product.id === selected
  );

  useEffect(()=>{
    if(!modal)return;
    const previous=document.activeElement as HTMLElement|null;
    const dialog=dialogRef.current;dialog?.querySelector<HTMLElement>('button')?.focus();
    function keys(event:KeyboardEvent){
      if(event.key==='Escape'){setModal('');return;}
      if(event.key!=='Tab'||!dialog)return;
      const controls=Array.from(dialog.querySelectorAll<HTMLElement>('button,input,select,textarea,a[href],[tabindex="0"]')).filter(el=>!el.hasAttribute('disabled')&&el.getClientRects().length>0);
      const first=controls[0],last=controls[controls.length-1];
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
    }
    document.addEventListener('keydown',keys);return()=>{document.removeEventListener('keydown',keys);previous?.focus();};
  },[modal]);

  function openModal(type: string, product = "") {
    setModal(type);
    setSelected(product);
    setMenu(false);
  }

  function closeModal() {
    setModal("");
  }

  return (
    <>
      <div className="topbar">
        <div className="container topbar-inner">
          <span>{texts.topbar}</span>
          <span>{texts.topbarNote}</span>
        </div>
      </div>

      <header className="header">
        <div className="container navbar">
          <a href="#home" className="brand">
            <Image unoptimized width={100} height={80} src={texts.logo||"/rani-logo.png"} alt={texts.company} />
            <span>{texts.brandLabel}</span>
          </a>

          <button
            className="menu-toggle"
            aria-label="Toggle navigation"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? "✕" : "☰"}
          </button>

          <nav className={`navlinks ${menu ? "open" : ""}`}>
            <a href="#home" onClick={() => setMenu(false)}>Home</a>
            <a href="#about" onClick={() => setMenu(false)}>About Us</a>
            <Link href="/products" onClick={() => setMenu(false)}>Products</Link>
            <Link href="/cart" onClick={() => setMenu(false)}>Cart</Link>
            <a href="#services" onClick={() => setMenu(false)}>Logistics</a>
            <a href="#contact" onClick={() => setMenu(false)}>Contact</a>

            <button
              className="plain-button"
              onClick={() => openModal("Customer Login")}
            >
              Login
            </button>

            <button
              className="btn primary"
              onClick={() => openModal("Request Quotation")}
            >
              Get a Quote
            </button>
          </nav>
        </div>
      </header>

      <main>
        {sections.hero && (<section id="home" className="hero" style={{backgroundImage:`linear-gradient(90deg, #102c20f5, #102c20b0, #102c2040), url(${JSON.stringify(texts.heroImage)})`}}>
          <div className="container hero-content">
            <span className="eyebrow">
              {texts.heroEyebrow}
            </span>

            <h1 style={{whiteSpace:"pre-line"}}>{texts.heroTitle}</h1>

            <p>
              {texts.heroDescription}
            </p>

            <div className="button-row">
              <a href="#products" className="btn light">
                Explore Products →
              </a>

              <button
                className="btn white-outline"
                onClick={() => openModal("Request Quotation")}
              >
                Request Quotation
              </button>
            </div>

            <div className="hero-features">
              {texts.heroFeatures}
            </div>
          </div>
        </section>)}

        {sections.market && (<section className="market-section">
          <div className="container market-panel">
            <div>
              <span className="eyebrow">SELECT YOUR MARKET</span>
              <h2>{texts.marketTitle}</h2>
              <p>{texts.marketDescription}</p>
            </div>

            <div className="market-buttons">
              {["India", "International"].map((item) => (
                <button
                  key={item}
                  className={`market-button ${market === item ? "active" : ""}`}
                  aria-pressed={market === item}
                  onClick={() => setMarket(item)}
                >
                  <strong>{item}</strong>
                  <small>
                    {item === "India" ? "Domestic Orders" : "Export Orders"}
                  </small>
                </button>
              ))}
            </div>
          </div>
        </section>)}

        {sections.categories && (<section className="section" id="categories">
          <div className="container">
            <div className="section-heading">
              <span className="eyebrow">{texts.categoriesEyebrow}</span>
              <h2>{texts.categoriesTitle}</h2>
              <p>{texts.categoriesDescription}</p>
            </div>

            <div className="category-grid">
              {categories.map((item) => (
                <article className="card" key={item.id}>
                  <ProductPhoto file={item.image} name={item.name} />

                  <div className="card-body">
                    <h3>{item.name}</h3>
                    <p>{item.description}</p>

                    <a
                      href="#products"
                      className="text-link"
                      onClick={() => {
                        setCategory(item.filter);
                        setSearch("");
                      }}
                    >
                      Explore Products →
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>)}

        <section id="products" className="section soft">
          <div className="container">
            <div className="section-heading">
              <span className="eyebrow">{texts.productsEyebrow}</span>
              <h2>{texts.productsTitle}</h2>
              <p>{texts.productsDescription}</p>
            </div>

            {sections.catalogue && <Catalogue embedded />}
            {sections.sourcing && <>
            <h3>{texts.sourcingTitle}</h3><p>{texts.sourcingDescription}</p>
            <div className="catalogue-toolbar">
              <div className="filters">
                {["All", ...Array.from(new Set([...categories.map(item=>item.filter),...products.map(item=>item.category)]))].map((item) => (
                  <button
                    key={item}
                    className={`filter ${category === item ? "active" : ""}`}
                    aria-pressed={category === item}
                    onClick={() => setCategory(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>

              <input
                className="search"
                placeholder="Search products..."
                aria-label="Search products"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <p className="result-count">
              Showing {filtered.length} of {products.length} products
            </p>

            <div className="product-grid">
              {filtered.map((product) => (
                <article className="card product-card" key={product.id}>
                  <button
                    className="photo-button"
                    onClick={() => openModal("Product Details", product.id)}
                    aria-label={`View ${product.name}`}
                  >
                    <ProductPhoto
                      file={product.image}
                      name={product.name}
                    />
                  </button>

                  <div className="card-body">
                    <span className="tag">{product.category}</span>
                    <h3>{product.name}</h3>

                    <div className="spec">
                      <span>Origin</span>
                      <strong>{product.origin}</strong>
                    </div>

                    <div className="spec">
                      <span>Packaging</span>
                      <strong>{product.pack}</strong>
                    </div>

                    <div className="spec">
                      <span>Sample MOQ</span>
                      <strong>
                        {market === "India" ? product.india : product.export}
                      </strong>
                    </div>

                    <div className="spec">
                      <span>Availability</span>
                      <strong>On Request</strong>
                    </div>

                    <div className="product-actions">
                      <button
                        className="btn primary"
                        onClick={() => openModal("Request Quotation", product.name)}
                      >
                        Request Quotation
                      </button>

                      <button
                        className="btn outline"
                        onClick={() => openModal("Sample Request", product.name)}
                      >
                        Request Sample
                      </button>

                      <button
                        className="text-link"
                        onClick={() => openModal("Product Details", product.id)}
                      >
                        View Details →
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {filtered.length === 0 && (
              <div className="empty">
                No matching products found.
                <button
                  className="text-link"
                  onClick={() => {
                    setSearch("");
                    setCategory("All");
                  }}
                >
                  Clear Filters
                </button>
              </div>
            )}

            <p className="demo-note">
              {texts.sourcingNote}
            </p></>}
          </div>
        </section>

        {sections.about && (<section id="about" className="section">
          <div className="container about-grid">
            <div className="about-photo" style={{backgroundImage:`linear-gradient(0deg, #183f2ed0, transparent), url(${JSON.stringify(texts.aboutImage)})`}}>
              <div>
                <h3>{texts.aboutImageTitle}</h3>
                <p>{texts.aboutImageCaption}</p>
              </div>
            </div>

            <div className="about-content">
              <span className="eyebrow">{texts.aboutEyebrow}</span>
              <h2>{texts.aboutTitle}</h2>

              <p>
                {texts.aboutParagraph1}
              </p>

              <p>
                {texts.aboutParagraph2}
              </p>

              <div className="feature-list">{texts.aboutFeatures.split("\n").filter(Boolean).map((feature,index)=><span key={index}>✓ {feature}</span>)}</div>

              <a href="#contact" className="btn primary">
                Connect With Us →
              </a>
            </div>
          </div>
        </section>)}

        {sections.services && (<section id="services" className="section soft">
          <div className="container">
            <div className="section-heading">
              <span className="eyebrow">{texts.servicesEyebrow}</span>
              <h2>{texts.servicesTitle}</h2>
              <p>{texts.servicesDescription}</p>
            </div>

            <div className="service-grid">
              {services.map(({id,number,title,description,action}) => (
                <article className="service-card" key={id}>
                  <div className="service-number">{number}</div>
                  <h3>{title}</h3>
                  <p>{description}</p>

                  <button
                    className="text-link"
                    onClick={() =>
                      openModal(
                        action === "status"
                          ? "Shipment Status"
                          : "Logistics Quotation",
                        title
                      )
                    }
                  >
                    {action === "status" ? "View Status" : "Request Service"} →
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>)}

        {sections.process && (<section className="section">
          <div className="container">
            <div className="section-heading">
              <span className="eyebrow">{texts.processEyebrow}</span>
              <h2>{texts.processTitle}</h2>
            </div>

            <div className="process-grid">
              {content.steps.filter(item=>item.visible).map(({id,number,title,description}) => (
                <div className="process-card" key={id}>
                  <div className="step">{number}</div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>)}

        {sections.cta && (<section className="cta">
          <div className="container cta-inner">
            <div>
              <span className="eyebrow">{texts.ctaEyebrow}</span>
              <h2>{texts.ctaTitle}</h2>
              <p>{texts.ctaDescription}</p>
            </div>

            <button
              className="btn light"
              onClick={() => openModal("Request Quotation")}
            >
              Get a Quotation →
            </button>
          </div>
        </section>)}

        {sections.contact && (<section id="contact" className="section">
          <div className="container contact-grid">
            <div>
              <span className="eyebrow">{texts.contactEyebrow}</span>
              <h2>{texts.contactTitle}</h2>

              <p className="contact-intro">
                {texts.contactDescription}
              </p>

              <div className="contact-details">
                <div>
                  <strong>Company</strong>
                  <span>{texts.company}</span>
                </div>
                <div>
                  <strong>Business Location</strong>
                  <span>
  {texts.address}
</span>
                </div>
                <div>
                  <strong>Email</strong>
                 <a href={`mailto:${texts.email}`}>{texts.email}</a>
                </div>
                <div>
                  <strong>WhatsApp</strong>
                 <a
  href={`https://wa.me/${texts.whatsapp.replace(/\D/g, "")}`}
  target="_blank"
  rel="noopener noreferrer"
>
  {texts.whatsapp}
</a>
                </div>
              </div>
            </div>

            <form
              className="form-panel"
              onSubmit={(event) => {
                event.preventDefault();
                setContactPreview(true);
              }}
            >
              <h3>Business Inquiry</h3>

              <label>
                Full Name
                <input placeholder="Enter your name" required />
              </label>

              <label>
                Email Address
                <input type="email" placeholder="Enter email" required />
              </label>

              <label>
                Inquiry Type
                <select>
                  <option>Product Inquiry</option>
                  <option>Export Inquiry</option>
                  <option>Logistics Services</option>
                  <option>Business Partnership</option>
                </select>
              </label>

              <label>
                Message
                <textarea rows={4} placeholder="Enter your requirements" required />
              </label>

              <button className="btn primary" type="submit">
                Preview Inquiry
              </button>

              <small>Demo only. No information is transmitted or saved.</small>

              {contactPreview && (
                <div className="notice">
                  Form validation completed. No inquiry has been sent.
                </div>
              )}
            </form>
          </div>
        </section>)}
      </main>

      {sections.footer && <footer className="footer">
        <div className="container footer-grid">
          <div>
            <Image unoptimized width={100} height={80}
              className="footer-logo"
              src={texts.logo||"/rani-logo.png"}
              alt={texts.company}
            />
            <h3>{texts.brandName}</h3>
            <p>{texts.footerDescription}</p>
            <p>{texts.footerLocation}</p>
          </div>

          <div>
            <h3>Quick Links</h3>
            <a href="#home">Home</a>
            <a href="#about">About Us</a>
            <a href="#products">All Products</a>
            <a href="#services">Logistics Services</a>
            <a href="#contact">Contact Us</a>
          </div>

          <div>
            <h3>Customer Services</h3>
            <button onClick={() => openModal("Customer Login")}>Customer Login</button>
            <button onClick={() => openModal("Customer Registration")}>Create Account</button>
            <button onClick={() => openModal("Request Quotation")}>Request Quotation</button>
            <button onClick={() => openModal("Sample Request")}>Sample Request</button>
            <button onClick={() => openModal("Shipment Status")}>Shipment Status</button>
          </div>

          <div>
            <h3>Business</h3>
            <a href="#categories">Product Categories</a>
            <a href="#contact">Business Inquiry</a>
            <Link href="/login">Admin Login</Link>
            <small>{texts.footerNote}</small>
          </div>
        </div>

        <div className="container footer-bottom">
          <span>{texts.copyright}</span>
          <span>{texts.footerTagline}</span>
        </div>
      </footer>}

      {modal && (
        <div className="overlay" onClick={closeModal}>
          <section
            ref={dialogRef}
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label={modal}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="close"
              aria-label="Close"
              onClick={closeModal}
            >
              ✕
            </button>

            <span className="eyebrow">FRONTEND PREVIEW</span>
            <h2>{modal}</h2>

            {modal === "Product Details" && activeProduct ? (
              <div className="detail-panel">
                <ProductPhoto
                  file={activeProduct.image}
                  name={activeProduct.name}
                />
                <h3>{activeProduct.name}</h3>
                <p>Category: {activeProduct.category}</p>
                <p>Country of Origin: {activeProduct.origin}</p>
                <p>Packaging: {activeProduct.pack}</p>
                <p>Domestic MOQ: {activeProduct.india}</p>
                <p>International MOQ: {activeProduct.export}</p>
                <p>
  <strong>Quality & Specifications:</strong>{" "}
  {activeProduct.details}
</p>
                <p>Availability: On request</p>

                <button
                  className="btn primary"
                  onClick={() => openModal("Request Quotation", activeProduct.name)}
                >
                  Request Quotation
                </button>

                <button
                  className="btn outline"
                  onClick={() => openModal("Sample Request", activeProduct.name)}
                >
                  Request Sample
                </button>
              </div>
            ) : modal === "Customer Login" ? (
              <div className="form-stack">
                <div className="notice">
                  Authentication is not connected. Do not enter real credentials.
                </div>

                <label>
                  Email Address
                  <input type="email" placeholder="Email address" disabled />
                </label>

                <label>
                  Password
                  <input type="password" placeholder="Password" disabled />
                </label>

                <button className="btn primary" disabled>
                  Login — Coming Soon
                </button>

                {modal === "Customer Login" && (
                  <button
                    className="btn outline"
                    onClick={() => openModal("Customer Registration")}
                  >
                    Create Account
                  </button>
                )}
              </div>
            ) : modal === "Customer Registration" ? (
              <div className="form-stack">
                <div className="notice">
                  Registration design preview. Account creation is not enabled.
                </div>

                <label>
                  Account Type
                  <select
                    value={accountType}
                    onChange={(event) => setAccountType(event.target.value)}
                  >
                    <option>Individual</option>
                    <option>Company</option>
                  </select>
                </label>

                <label>
                  {accountType === "Company" ? "Company Name" : "Customer Name"}
                  <input disabled placeholder="Name" />
                </label>

                <label>
                  Email Address
                  <input type="email" disabled placeholder="Email address" />
                </label>

                <label>
                  WhatsApp Number
                  <input type="tel" disabled placeholder="Country code and number" />
                </label>

                <label>
                  Password
                  <input type="password" disabled placeholder="Password" />
                </label>

                <button className="btn primary" disabled>
                  Register — Coming Soon
                </button>
              </div>
            ) : modal === "Shipment Status" ? (
              <div className="notice">
                Shipment information will be available after secure
                customer authentication and database integration.
              </div>
            ) : (
              <QuotationForm market={market} product={selected} sampleRequested={modal==='Sample Request'} />
            )}
          </section>
        </div>
      )}
    </>
  );
}


