import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { Breadcrumbs } from "@/components/site/PageKit.js";
import { QuantityStepper } from "@/components/QuantityStepper.js";
import { useAuth } from "@/hooks/auth.js";
import { useCart, type CartProduct } from "@/hooks/cart.js";
import { api, ApiError } from "@/utils/api.js";
import { COUNTRIES, findCountry } from "@/utils/countries.js";
import { formatPrice, normalizeWhatsAppNumber, parseJson, type SpecItem } from "@/utils/utils.js";
import { companyInfo } from "@/utils/siteData.js";
import {
  catalogueCategoryBySlug,
  isCataloguePartProduct,
  partModelLabel,
} from "@/utils/catalogue.js";
import {
  ArrowLeft,
  ArrowRight,
  CartIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  HeadsetIcon,
  MailIcon,
  PhoneIcon,
  ShieldCheck,
} from "@/components/Icons.js";
import type { Product } from "@/utils/types.js";

const availabilityLabel = (availability?: Product["availability"]) =>
  availability === "IN_STOCK"
    ? "In stock"
    : availability === "LIMITED"
      ? "Limited stock"
      : availability === "ON_REQUEST"
        ? "On request"
        : "";

const availabilityTone = (availability?: Product["availability"]) =>
  availability === "IN_STOCK" ? "stock" : availability === "LIMITED" ? "limited" : "request";

const createSubmissionId = () =>
  `sub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const productSpecs = (product: CartProduct): SpecItem[] => {
  if (isCataloguePartProduct(product)) return product.specifications ?? [];
  return parseJson<SpecItem[]>(product.specifications, []);
};

const productImage = (product: CartProduct): string | null => {
  if (isCataloguePartProduct(product)) {
    return product.image ?? catalogueCategoryBySlug(product.categorySlug)?.image ?? null;
  }
  return parseJson<string[]>(product.images, [])[0] ?? null;
};

type Confirmation = {
  reference: string;
  itemCount: number;
  totalQuantity: number;
  name: string;
  email: string;
  phone: string;
  duplicate?: boolean;
};

export function QuotePage() {
  const { items, count, remove, setQuantity, clear } = useCart();
  const { user } = useAuth();
  const location = useLocation();
  const [params] = useSearchParams();
  const submissionId = useRef(createSubmissionId());
  const partParam = params.get("part") ?? params.get("partNumber") ?? "";

  const [notes, setNotes] = useState<Record<string, string>>({});
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [company, setCompany] = useState("");
  const [country, setCountry] = useState("");
  const [additionalMessage, setAdditionalMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "pending" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [submitted, setSubmitted] = useState<Confirmation | null>(null);

  const nextPath = `${location.pathname}${location.search}`;
  const loginHref = `/login?next=${encodeURIComponent(nextPath)}`;
  const registerHref = `/register?next=${encodeURIComponent(nextPath)}`;

  const totalQuantity = useMemo(() => count, [count]);
  const selectedCountry = useMemo(() => findCountry(country), [country]);
  const dialCode = selectedCountry?.dialCode ?? "";
  const normalizedPhonePreview = useMemo(
    () => normalizeWhatsAppNumber(whatsapp, selectedCountry?.name ?? country),
    [whatsapp, selectedCountry, country],
  );
  const pricedItems = items.filter(({ product }) => typeof product.price === "number" && product.price > 0);
  const allPriced = items.length > 0 && pricedItems.length === items.length;
  const pricedTotal = pricedItems.reduce((total, { product, quantity }) =>
    typeof product.price === "number" ? total + product.price * quantity : total, 0);
  const firstPricedItem = pricedItems[0];
  const currency = firstPricedItem?.product.currency ?? "USD";

  useEffect(() => {
    if (!user) return;
    setFullName((current) => current || user.name || "");
    setEmail((current) => current || user.email || "");
    setWhatsapp((current) => current || user.phone || "");
    setCompany((current) => current || user.company || "");
    setCountry((current) => current || findCountry(user.country)?.name || "");
  }, [user]);

  useEffect(() => {
    if (!items.length && partParam) {
      setAdditionalMessage((current) =>
        current || `I am looking for part number ${partParam}. Please confirm availability, fitment and pricing.`);
    }
  }, [items.length, partParam]);

  const clearFieldError = (field: string) => {
    if (fieldErrors[field]) setFieldErrors((current) => ({ ...current, [field]: "" }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === "pending") return;

    const nextErrors: Record<string, string> = {};
    if (!fullName.trim()) nextErrors.fullName = "Enter your full name.";
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = "Enter a valid email address.";
    const normalizedPhone = normalizeWhatsAppNumber(whatsapp, selectedCountry?.name ?? country);
    if (!country.trim() || !selectedCountry) {
      nextErrors.country = "Select your country.";
    }
    if (!whatsapp.trim() || !normalizedPhone) {
      nextErrors.whatsapp = selectedCountry
        ? "Enter a valid WhatsApp number for the selected country."
        : "Select your country and enter a valid WhatsApp number.";
    }
    const internationalPhone = normalizedPhone ? `+${normalizedPhone}` : whatsapp.trim();
    if (!items.length && !additionalMessage.trim()) {
      nextErrors.additionalMessage = "Add products to your cart or describe the part you need.";
    }
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setStatus("error");
      setErrorMessage("Please complete the highlighted fields before sending your request.");
      const firstInvalid = document.querySelector<HTMLElement>(".quote-field .is-invalid");
      firstInvalid?.focus();
      return;
    }

    const requestItems = items.map(({ product, quantity }) => {
      const isCataloguePart = isCataloguePartProduct(product);
      const image = productImage(product);
      const model = isCataloguePart
        ? partModelLabel(product.models)
        : [product.equipmentBrand, product.equipmentModel].filter(Boolean).join(" · ") || null;
      return {
        productId: (isCataloguePart ? product.productId : undefined) ?? product.id,
        name: product.name,
        slug: product.slug,
        partNumber: product.partNumber ?? null,
        manufacturer: isCataloguePart ? product.manufacturer : product.manufacturer ?? null,
        model,
        quantity,
        specifications: productSpecs(product),
        image: image ?? null,
        note: (notes[product.id] ?? "").trim() || null,
      };
    });

    setStatus("pending");
    setErrorMessage("");

    try {
      const res = await api.post<{
        status: string;
        reference: string;
        duplicate?: boolean;
        quotation: { id: string; reference: string; createdAt: string; itemCount: number; totalQuantity: number };
      }>("/quotations", {
        name: fullName.trim(),
        email: email.trim(),
        company: company.trim(),
        phone: internationalPhone,
        country: selectedCountry?.name ?? country.trim(),
        message: additionalMessage.trim(),
        partNumber: partParam || undefined,
        submissionId: submissionId.current,
        items: requestItems,
      });

      setSubmitted({
        reference: res.reference,
        itemCount: res.quotation.itemCount,
        totalQuantity: res.quotation.totalQuantity,
        name: fullName.trim(),
        email: email.trim(),
        phone: internationalPhone,
        duplicate: res.duplicate,
      });
      clear();
      setNotes({});
      setAdditionalMessage("");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setStatus("error");
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : "Something went wrong. Please try again or call our team.",
      );
    }
  };

  if (submitted) {
    return (
      <div className="quote-page">
        <div className="ns-container">
          <div className="cart-v2__top">
            <div className="cart-v2__heading">
              <Breadcrumbs
                items={[
                  { label: "Cart", to: "/cart" },
                  { label: "Request a quote" },
                  { label: "Confirmation" },
                ]}
              />
              <p className="ns-eyebrow"><span />Confirmation</p>
              <h1>Quotation request <em>received.</em></h1>
              <p className="cart-v2__intro">
                Your pricing request is now with the Hammer Industrial team. Keep the reference below for follow-up.
              </p>
            </div>

            <ol className="cart-v2__steps" aria-label="Request progress">
              <li>
                <span>01</span>
                <div><strong>Cart</strong><small>Review parts</small></div>
              </li>
              <li>
                <span>02</span>
                <div><strong>Request quote</strong><small>Confirm details</small></div>
              </li>
              <li className="is-active">
                <span>03</span>
                <div><strong>Confirmation</strong><small>We respond</small></div>
              </li>
            </ol>
          </div>

          <div className="quote-success">
            <span className="quote-success__icon"><CheckIcon /></span>
            <p className="ns-eyebrow quote-success__eyebrow"><span />Quote request sent</p>
            <h1>Your quotation request is <em>in.</em></h1>
            <p>
              Thank you, {submitted.name.split(" ")[0] || "there"}. Our parts specialists are reviewing{" "}
              {submitted.itemCount} item{submitted.itemCount === 1 ? "" : "s"}{" "}
              ({submitted.totalQuantity} unit{submitted.totalQuantity === 1 ? "" : "s"}). We will prepare
              your pricing and send it directly by WhatsApp or email — no account required.
            </p>

            <div className="quote-success__ref">
              <span>Reference <strong>{submitted.reference}</strong></span>
              <span>Line items <strong>{submitted.itemCount}</strong></span>
              <span>Total units <strong>{submitted.totalQuantity}</strong></span>
            </div>

            <ol className="quote-success__steps">
              <li>
                <span>01</span>
                <strong>Review</strong>
                <small>We verify part numbers, fitment and availability for every requested item.</small>
              </li>
              <li>
                <span>02</span>
                <strong>Pricing prepared</strong>
                <small>Our team prepares unit pricing, freight, taxes, delivery time and payment terms.</small>
              </li>
              <li>
                <span>03</span>
                <strong>Direct delivery</strong>
                <small>Your quotation is sent to {submitted.phone || submitted.email} via WhatsApp or email.</small>
              </li>
            </ol>

            <div className="quote-success__actions">
              <Link to="/products" className="ns-btn ns-btn--primary ns-btn--lg">
                Continue shopping <ArrowRight />
              </Link>
              {user ? (
                <Link to="/account/quotations" className="ns-btn ns-btn--ghost ns-btn--lg">
                  View my quotations
                </Link>
              ) : (
                <Link to={registerHref} className="ns-btn ns-btn--ghost ns-btn--lg">
                  Create an optional account
                </Link>
              )}
            </div>
            {!user && (
              <p className="quote-success__guest-note">
                You do not need an account to receive your quote. If you register later with{" "}
                <strong>{submitted.email}</strong>, this request will link to your buyer account automatically.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="quote-page">
      <div className="ns-container">
        <div className="cart-v2__top">
          <div className="cart-v2__heading">
            <Breadcrumbs
              items={[
                { label: "Cart", to: "/cart" },
                { label: "Request a quote" },
              ]}
            />
            <p className="ns-eyebrow"><span />Request a quote</p>
            <h1>Request your <em>quotation.</em></h1>
            <p className="cart-v2__intro">
              Review your selected parts, share your contact details and submit without registering.
              A Hammer Industrial specialist prepares your pricing and sends it directly via WhatsApp or email.
            </p>
          </div>

          <ol className="cart-v2__steps" aria-label="Request progress">
            <li>
              <span>01</span>
              <div><strong>Cart</strong><small>Review parts</small></div>
            </li>
            <li className="is-active">
              <span>02</span>
              <div><strong>Request quote</strong><small>Confirm details</small></div>
            </li>
            <li>
              <span>03</span>
              <div><strong>Confirmation</strong><small>We respond</small></div>
            </li>
          </ol>
        </div>

        <form className="quote-layout" onSubmit={handleSubmit} noValidate>
          <div className="quote-main">
            {!user && (
              <div className="quote-banner quote-banner--info" role="status">
                <ShieldCheck />
                <div>
                  <strong>No account required.</strong> Submit your quotation request as a guest. Your
                  details are only shared with Hammer Industrial authorized administrators.
                  <div className="quote-banner__actions">
                    <span className="quote-banner__link">Already have an account?</span>
                    <Link to={loginHref} className="quote-banner__link quote-banner__link--ghost">
                      Sign in to link this request
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {status === "error" && errorMessage && (
              <div className="quote-banner quote-banner--error" role="alert">
                <CloseIcon />
                <div>
                  <strong>Could not send your request.</strong> {errorMessage}
                </div>
              </div>
            )}

            {user && (
              <section className="quote-card quote-identity" aria-label="Signed in account">
                <span className="quote-identity__avatar" aria-hidden="true">
                  {user.name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "HI"}
                </span>
                <div className="quote-identity__body">
                  <span className="quote-identity__eyebrow">Linked to your buyer account</span>
                  <strong>{user.name}</strong>
                  <span>{user.email}{user.company ? ` · ${user.company}` : ""}</span>
                </div>
                <span className="quote-identity__badge"><CheckIcon /> Signed in</span>
              </section>
            )}

            <section className="quote-card" aria-labelledby="quote-contact-title">
              <div className="quote-section-head">
                <div className="quote-section-head__title">
                  <span className="quote-section-head__num">01</span>
                  <div>
                    <h2 id="quote-contact-title">Your contact details</h2>
                    <p>
                      Required so our team can prepare and send your quotation directly via WhatsApp or email.
                    </p>
                  </div>
                </div>
              </div>

              <div className="quote-fields">
                <label className="quote-field">
                  <span>Full name <i>Required</i></span>
                  <input
                    autoComplete="name"
                    value={fullName}
                    onChange={(event) => { setFullName(event.target.value); clearFieldError("fullName"); }}
                    className={fieldErrors.fullName ? "is-invalid" : ""}
                    aria-invalid={Boolean(fieldErrors.fullName)}
                    placeholder="e.g. Ahmed Khan"
                  />
                  {fieldErrors.fullName && <p className="quote-field__error">{fieldErrors.fullName}</p>}
                </label>

                <label className="quote-field">
                  <span>Email address <i>Required</i></span>
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => { setEmail(event.target.value); clearFieldError("email"); }}
                    className={fieldErrors.email ? "is-invalid" : ""}
                    aria-invalid={Boolean(fieldErrors.email)}
                    placeholder="you@company.com"
                  />
                  {fieldErrors.email && <p className="quote-field__error">{fieldErrors.email}</p>}
                </label>

                <label className="quote-field">
                  <span>Country <i>Required</i></span>
                  <select
                    autoComplete="country-name"
                    value={selectedCountry?.name ?? ""}
                    onChange={(event) => {
                      setCountry(event.target.value);
                      clearFieldError("country");
                      clearFieldError("whatsapp");
                    }}
                    className={fieldErrors.country ? "is-invalid" : ""}
                    aria-invalid={Boolean(fieldErrors.country)}
                  >
                    <option value="">Select your country</option>
                    {COUNTRIES.map((option) => (
                      <option key={option.code} value={option.name}>
                        {option.name} (+{option.dialCode})
                      </option>
                    ))}
                  </select>
                  {fieldErrors.country && <p className="quote-field__error">{fieldErrors.country}</p>}
                </label>

                <label className="quote-field">
                  <span>Contact / WhatsApp number <i>Required</i></span>
                  <div className={`quote-phone${fieldErrors.whatsapp ? " is-invalid" : ""}`}>
                    <span className="quote-phone__prefix">{dialCode ? `+${dialCode}` : "+"}</span>
                    <input
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      value={whatsapp}
                      onChange={(event) => {
                        setWhatsapp(event.target.value.replace(/[^\d\s()-]/g, ""));
                        clearFieldError("whatsapp");
                      }}
                      aria-invalid={Boolean(fieldErrors.whatsapp)}
                      placeholder={selectedCountry ? "300 1234567" : "Select country first"}
                      disabled={!selectedCountry}
                    />
                  </div>
                  {selectedCountry && (
                    <small>Enter your number without the country code, for example 0344 2000105.</small>
                  )}
                  {fieldErrors.whatsapp && <p className="quote-field__error">{fieldErrors.whatsapp}</p>}
                </label>

                <label className="quote-field">
                  <span>Company name <i>Optional</i></span>
                  <input
                    autoComplete="organization"
                    value={company}
                    onChange={(event) => setCompany(event.target.value)}
                    placeholder="Company or fleet name"
                  />
                </label>

                <label className="quote-field quote-field--full">
                  <span>Additional message <i>Optional</i></span>
                  <textarea
                    rows={4}
                    value={additionalMessage}
                    onChange={(event) => { setAdditionalMessage(event.target.value); clearFieldError("additionalMessage"); }}
                    className={fieldErrors.additionalMessage ? "is-invalid" : ""}
                    aria-invalid={Boolean(fieldErrors.additionalMessage)}
                    placeholder="Delivery requirements, required dates, fitment details, serial numbers or preferred brands..."
                  />
                  {fieldErrors.additionalMessage && <p className="quote-field__error">{fieldErrors.additionalMessage}</p>}
                </label>
              </div>
            </section>

            <section className="quote-card" aria-labelledby="quote-parts-title">
              <div className="quote-section-head">
                <div className="quote-section-head__title">
                  <span className="quote-section-head__num">02</span>
                  <div>
                    <h2 id="quote-parts-title">Selected products</h2>
                    <p>
                      Product names, part numbers, manufacturers, models, quantities and specifications are included automatically.
                    </p>
                  </div>
                </div>
                <span className="quote-section-head__count">
                  {items.length} line item{items.length === 1 ? "" : "s"}
                </span>
              </div>

              {items.length > 0 ? (
                <div className="quote-items">
                  {items.map(({ product, quantity }) => {
                    const isCataloguePart = isCataloguePartProduct(product);
                    const image = productImage(product);
                    const lineTotal = !isCataloguePart && product.price > 0
                      ? product.price * quantity
                      : isCataloguePart && typeof product.price === "number" && product.price > 0
                        ? product.price * quantity
                        : null;
                    const stockLabel = isCataloguePart
                      ? product.availability ?? ""
                      : availabilityLabel(product.availability);
                    const stockTone = isCataloguePart ? "request" : availabilityTone(product.availability);
                    const categoryName = isCataloguePart
                      ? catalogueCategoryBySlug(product.categorySlug)?.name ?? "Parts catalogue"
                      : product.category.name;
                    const fitment = isCataloguePart
                      ? partModelLabel(product.models)
                      : [product.equipmentBrand, product.equipmentModel].filter(Boolean).join(" · ") || "Confirm fitment";
                    const manufacturer = isCataloguePart ? product.manufacturer : product.manufacturer;
                    const specs = productSpecs(product);
                    const noteId = `quote-note-${product.id}`;

                    return (
                      <article className="quote-item" key={product.id}>
                        <div className="quote-item__head">
                          <Link
                            to={`/products/${product.slug}`}
                            className="quote-item__media"
                            aria-label={`View ${product.name}`}
                          >
                            {image ? (
                              <img src={image} alt={product.name} loading="lazy" />
                            ) : (
                              <span className="image-fallback">{isCataloguePart ? "Product image not provided" : "Hammer Industrial"}</span>
                            )}
                          </Link>

                          <div className="quote-item__info">
                            <span className="quote-item__kicker">
                              {categoryName}
                              {product.partNumber ? ` · ${product.partNumber}` : ""}
                            </span>
                            <h3><Link to={`/products/${product.slug}`}>{product.name}</Link></h3>
                            <div className="quote-item__meta">
                              <span>
                                {manufacturer ? `${manufacturer} · ` : ""}{fitment}
                              </span>
                              {stockLabel && (
                                <span className={`cart-v2__stock cart-v2__stock--${stockTone}`}>
                                  {stockLabel}
                                </span>
                              )}
                            </div>
                            {specs.length > 0 && (
                              <dl className="quote-item__specs">
                                {specs.slice(0, 4).map((spec, index) => (
                                  <div key={`${spec.label}-${index}`}>
                                    <dt>{spec.label}</dt>
                                    <dd>{spec.value}</dd>
                                  </div>
                                ))}
                              </dl>
                            )}
                          </div>

                          <div className="quote-item__qty">
                            <span className="quote-item__label">Quantity</span>
                            <QuantityStepper
                              value={quantity}
                              onChange={(value) => setQuantity(product.id, value)}
                              label={`Quantity for ${product.name}`}
                            />
                            <button
                              type="button"
                              className="quote-item__remove"
                              onClick={() => remove(product.id)}
                            >
                              Remove
                            </button>
                          </div>

                          <div className="quote-item__price">
                            <span className="quote-item__label">Reference</span>
                            <strong>
                              {lineTotal !== null
                                ? formatPrice(lineTotal, product.currency ?? "USD")
                                : "Price on request"}
                            </strong>
                            <small>
                              {lineTotal !== null
                                ? `${formatPrice(product.price as number, product.currency ?? "USD")} each`
                                : "Confirmed by specialist"}
                            </small>
                          </div>
                        </div>

                        <div className="quote-item__note">
                          <label htmlFor={noteId}>
                            <span className="quote-item__note-head">
                              <strong>Message for this part</strong>
                              <small>Serial number, model year, fitment questions…</small>
                            </span>
                            <textarea
                              id={noteId}
                              rows={2}
                              value={notes[product.id] ?? ""}
                              onChange={(event) =>
                                setNotes((current) => ({
                                  ...current,
                                  [product.id]: event.target.value,
                                }))
                              }
                              placeholder={`e.g. Serial number, model year, or preferred brand for ${product.name}`}
                            />
                          </label>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="quote-empty">
                  <span className="quote-empty__icon"><CartIcon /></span>
                  <div>
                    <h3>Your parts list is empty</h3>
                    <p>
                      Add parts from the catalogue to request pricing on specific items. You can still
                      send a general sourcing request by describing the part in the message above.
                    </p>
                  </div>
                  <div className="quote-empty__actions">
                    <Link to="/products" className="ns-btn ns-btn--ghost">Browse products</Link>
                  </div>
                </div>
              )}
            </section>
          </div>

          <aside className="quote-summary" aria-label="Quotation summary">
            <div className="quote-summary__head">
              <span className="quote-summary__eyebrow">Review before sending</span>
              <h2>Quotation summary</h2>
            </div>

            <div className="quote-summary__rows">
              <div className="quote-summary__row">
                <span>Line items</span><strong>{items.length}</strong>
              </div>
              <div className="quote-summary__row">
                <span>Total quantity</span><strong>{totalQuantity || (items.length ? 0 : 1)}</strong>
              </div>
              <div className="quote-summary__row">
                <span>Contact</span><strong>{fullName.trim() || "Not provided"}</strong>
              </div>
              <div className="quote-summary__row">
                <span>WhatsApp</span>
                <strong>{normalizedPhonePreview ? `+${normalizedPhonePreview}` : whatsapp.trim() || "Not provided"}</strong>
              </div>
              <div className="quote-summary__row">
                <span>Email</span><strong>{email.trim() || "Not provided"}</strong>
              </div>
              <div className="quote-summary__row">
                <span>Country</span><strong>{selectedCountry?.name || "Not provided"}</strong>
              </div>
              <div className="quote-summary__row quote-summary__row--total">
                <span>Estimated cart value</span>
                <strong>
                  {items.length && allPriced ? formatPrice(pricedTotal, currency) : "Pricing prepared by specialist"}
                </strong>
              </div>
            </div>

            {items.length > 0 && (
              <ul className="quote-summary__items">
                {items.map(({ product, quantity }) => (
                  <li key={product.id}>
                    <span>{product.name}</span>
                    <strong>× {quantity}</strong>
                  </li>
                ))}
              </ul>
            )}

            <p className="quote-summary__note">
              No payment is taken online. Our team prepares final unit pricing, shipping, taxes and
              delivery time, then sends the quotation directly via WhatsApp or email.
            </p>

            <button
              type="submit"
              className="quote-summary__submit"
              disabled={status === "pending"}
              aria-busy={status === "pending"}
            >
              {status === "pending" ? "Submitting request…" : "Submit quotation request"} <ArrowRight />
            </button>

            <Link to="/cart" className="quote-summary__secondary">
              <ArrowLeft /> Back to cart
            </Link>

            <ul className="quote-summary__trust">
              <li><ShieldCheck /><span><strong>Private &amp; secure</strong> contact details</span></li>
              <li><CheckIcon /><span><strong>No account needed</strong> to request a quote</span></li>
              <li><HeadsetIcon /><span><strong>Specialist support</strong> within 1 business day</span></li>
            </ul>

            <div className="quote-summary__contact">
              <a href={companyInfo.phoneHref}>
                <PhoneIcon /> {companyInfo.phone}
              </a>
              <a href={companyInfo.emailHref}>
                <MailIcon /> {companyInfo.email}
              </a>
              <span><ClockIcon /> Same-day quotes · {companyInfo.hours}</span>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}
