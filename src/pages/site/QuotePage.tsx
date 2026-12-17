import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { Breadcrumbs } from "@/components/site/PageKit.js";
import { QuantityStepper } from "@/components/QuantityStepper.js";
import { useAuth } from "@/hooks/auth.js";
import { useCart } from "@/hooks/cart.js";
import { api, ApiError } from "@/utils/api.js";
import { formatPrice, parseJson } from "@/utils/utils.js";
import { companyInfo } from "@/utils/siteData.js";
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
  UserIcon,
} from "@/components/Icons.js";
import type { Product } from "@/utils/types.js";

const TIMELINE_OPTIONS = [
  "ASAP — urgent",
  "Within 1–2 weeks",
  "Within 1 month",
  "Flexible / planning ahead",
];

const PREFERENCE_OPTIONS = [
  "Either — best value",
  "OEM / genuine only",
  "Aftermarket / alternative",
  "Refurbished / used acceptable",
];

const SHIPPING_OPTIONS = [
  "Standard freight",
  "Express / expedited",
  "Local pickup",
  "Arrange my own freight",
];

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

const createReference = () =>
  `HI-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;

export function QuotePage() {
  const { items, count, remove, setQuantity, clear } = useCart();
  const { user, loading: authLoading } = useAuth();
  const location = useLocation();
  const [params] = useSearchParams();

  const partParam = params.get("part") ?? params.get("partNumber") ?? "";
  const machineParam = params.get("machine") ?? "";
  const productParam = params.get("product") ?? "";

  const [modalOpen, setModalOpen] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [deliveryLocation, setDeliveryLocation] = useState("");
  const [timeline, setTimeline] = useState("");
  const [preference, setPreference] = useState(PREFERENCE_OPTIONS[0]);
  const [shipping, setShipping] = useState(SHIPPING_OPTIONS[0]);
  const [sharedNote, setSharedNote] = useState("");
  const [attachment, setAttachment] = useState<File | null>(null);
  const [generalPart, setGeneralPart] = useState(partParam);
  const [generalMachine, setGeneralMachine] = useState(machineParam);
  const [generalMessage, setGeneralMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "pending" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [submitted, setSubmitted] = useState<{
    ref: string;
    lines: number;
    units: number;
    email: string;
  } | null>(null);

  const nextPath = `${location.pathname}${location.search}`;
  const loginHref = `/login?next=${encodeURIComponent(nextPath)}`;
  const registerHref = `/register?next=${encodeURIComponent(nextPath)}`;

  const pricedItems = items.filter(({ product }) => product.price > 0);
  const allPriced = items.length > 0 && pricedItems.length === items.length;
  const pricedTotal = pricedItems.reduce(
    (total, { product, quantity }) => total + product.price * quantity,
    0,
  );
  const currency = pricedItems[0]?.product.currency ?? "CAD";

  const initials = user
    ? user.name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("") || "HI"
    : "";

  useEffect(() => {
    if (!authLoading && !user) setModalOpen(true);
    if (user) setModalOpen(false);
  }, [authLoading, user]);

  useEffect(() => {
    if (!user) return;
    setPhone((current) => current || user.phone || "");
    setCompany((current) => current || user.company || "");
  }, [user]);

  useEffect(() => {
    if (!modalOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [modalOpen]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) {
      setModalOpen(true);
      return;
    }

    const nextErrors: Record<string, string> = {};
    if (!phone.trim()) nextErrors.phone = "Add a contact phone number.";
    if (!deliveryLocation.trim()) nextErrors.deliveryLocation = "Tell us where the parts should be delivered.";
    if (!timeline) nextErrors.timeline = "Choose a required timeline.";
    if (!items.length && !generalMessage.trim() && !generalPart.trim()) {
      nextErrors.general = "Describe the part you need or add a part number.";
    }
    setFieldErrors(nextErrors);

    if (Object.keys(nextErrors).length) {
      setStatus("error");
      setErrorMessage("Please complete the highlighted fields before sending your request.");
      const firstInvalid = document.querySelector<HTMLElement>(".quote-field .is-invalid");
      firstInvalid?.focus();
      return;
    }

    setStatus("pending");
    setErrorMessage("");

    const reference = createReference();
    const detailLines = [
      `Contact phone: ${phone.trim()}`,
      company.trim() || user.company ? `Company: ${company.trim() || user.company}` : "",
      `Delivery location: ${deliveryLocation.trim()}`,
      `Required timeline: ${timeline}`,
      `Part preference: ${preference}`,
      `Shipping method: ${shipping}`,
      sharedNote.trim() ? `Request notes: ${sharedNote.trim()}` : "",
    ].filter(Boolean);

    const buildForm = (base: Record<string, string>, message: string) => {
      const data = new FormData();
      Object.entries(base).forEach(([key, value]) => data.set(key, value));
      data.set("name", user.name);
      data.set("email", user.email);
      data.set("company", company.trim() || user.company || "");
      data.set("phone", phone.trim());
      data.set("message", message);
      data.set("deliveryLocation", deliveryLocation.trim());
      data.set("timeline", timeline);
      data.set("partPreference", preference);
      data.set("shippingMethod", shipping);
      data.set("requestNotes", sharedNote.trim());
      data.set("quoteRef", reference);
      if (attachment) data.set("attachment", attachment);
      return data;
    };

    try {
      if (items.length) {
        await Promise.all(
          items.map(({ product, quantity }) => {
            const productNote = (notes[product.id] ?? "").trim();
            const message = [
              `Part note: ${productNote || "No specific requirements provided."}`,
              "",
              "Request details:",
              ...detailLines,
            ].join("\n");
            const formData = buildForm(
              {
                productId: product.id,
                supplierId: product.supplierId,
                quantity: String(quantity),
                partNumber: product.partNumber ?? "",
                productNote,
              },
              message,
            );
            return api.postForm("/inquiries", formData);
          }),
        );
      } else {
        const message = [
          generalPart.trim() ? `Part number: ${generalPart.trim()}` : "",
          generalMachine.trim() ? `Machine / model: ${generalMachine.trim()}` : "",
          generalMessage.trim() ? `Details: ${generalMessage.trim()}` : "",
          "",
          "Request details:",
          ...detailLines,
        ]
          .filter((line, index, array) => line !== "" || array[index - 1] !== "")
          .join("\n");
        const formData = buildForm(
          {
            productId: productParam || "general-quote",
            supplierId: "general",
            quantity: "1",
            partNumber: generalPart.trim(),
            productNote: generalMessage.trim(),
          },
          message,
        );
        await api.postForm("/inquiries", formData);
      }

      const summary = {
        ref: reference,
        lines: items.length || 1,
        units: items.length ? count : 1,
        email: user.email,
      };
      clear();
      setNotes({});
      setSubmitted(summary);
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
              <h1>Request <em>received.</em></h1>
              <p className="cart-v2__intro">
                Your quote request is with our parts team. Keep the reference below for follow-up.
              </p>
            </div>

            <ol className="cart-v2__steps" aria-label="Request progress">
              <li>
                <span>01</span>
                <div><strong>Cart</strong><small>Review parts</small></div>
              </li>
              <li>
                <span>02</span>
                <div><strong>Request quote</strong><small>Confirm fitment</small></div>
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
            <h1>Your quote request is <em>in.</em></h1>
            <p>
              Thanks, {user?.name?.split(" ")[0] ?? "there"}. A parts specialist will review your{" "}
              {submitted.lines} item{submitted.lines === 1 ? "" : "s"} and reply to{" "}
              <strong>{submitted.email}</strong> with availability, fitment notes and pricing —
              usually the same business day.
            </p>

            <div className="quote-success__ref">
              <span>Reference <strong>{submitted.ref}</strong></span>
              <span>Line items <strong>{submitted.lines}</strong></span>
              <span>Total units <strong>{submitted.units}</strong></span>
            </div>

            <ol className="quote-success__steps">
              <li>
                <span>01</span>
                <strong>Review</strong>
                <small>We check part numbers and fitment against your machine details.</small>
              </li>
              <li>
                <span>02</span>
                <strong>Quote</strong>
                <small>You receive availability, lead times and confirmed pricing by email.</small>
              </li>
              <li>
                <span>03</span>
                <strong>Dispatch</strong>
                <small>Once approved, we order, inspect and ship with tracking.</small>
              </li>
            </ol>

            <div className="quote-success__actions">
              <Link to="/account/inquiries" className="ns-btn ns-btn--primary ns-btn--lg">
                View my requests <ArrowRight />
              </Link>
              <Link to="/products" className="ns-btn ns-btn--ghost ns-btn--lg">
                Continue shopping
              </Link>
            </div>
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
            <h1>Request your <em>quote.</em></h1>
            <p className="cart-v2__intro">
              Review the parts carried over from your list, add a note for each item and share a few
              delivery details. A specialist confirms fitment, availability and pricing before you order.
            </p>
          </div>

          <ol className="cart-v2__steps" aria-label="Request progress">
            <li>
              <span>01</span>
              <div><strong>Cart</strong><small>Review parts</small></div>
            </li>
            <li className="is-active">
              <span>02</span>
              <div><strong>Request quote</strong><small>Confirm fitment</small></div>
            </li>
            <li>
              <span>03</span>
              <div><strong>Confirmation</strong><small>We respond</small></div>
            </li>
          </ol>
        </div>

        <form className="quote-layout" onSubmit={handleSubmit} noValidate>
          <div className="quote-main">
            {!authLoading && !user && !modalOpen && (
              <div className="quote-banner quote-banner--info" role="status">
                <ShieldCheck />
                <div>
                  <strong>Sign in required.</strong> You can prepare your quote, but you will need
                  an account to send it and track responses.
                  <div className="quote-banner__actions">
                    <Link to={loginHref} className="quote-banner__link">Sign in</Link>
                    <Link to={registerHref} className="quote-banner__link quote-banner__link--ghost">
                      Create an account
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
                <span className="quote-identity__avatar" aria-hidden="true">{initials}</span>
                <div className="quote-identity__body">
                  <span className="quote-identity__eyebrow">Requesting as</span>
                  <strong>{user.name}</strong>
                  <span>{user.email}{user.company ? ` · ${user.company}` : ""}</span>
                </div>
                <span className="quote-identity__badge"><CheckIcon /> Signed in</span>
              </section>
            )}

            {items.length > 0 ? (
              <section className="quote-card" aria-labelledby="quote-parts-title">
                <div className="quote-section-head">
                  <div className="quote-section-head__title">
                    <span className="quote-section-head__num">01</span>
                    <div>
                      <h2 id="quote-parts-title">Selected parts</h2>
                      <p>
                        These items are carried over from your cart. Add a note for each part if you
                        have specific requirements.
                      </p>
                    </div>
                  </div>
                  <span className="quote-section-head__count">
                    {items.length} line item{items.length === 1 ? "" : "s"}
                  </span>
                </div>

                <div className="quote-items">
                  {items.map(({ product, quantity }) => {
                    const image = parseJson<string[]>(product.images, [])[0];
                    const lineTotal = product.price > 0 ? product.price * quantity : null;
                    const stockLabel = availabilityLabel(product.availability);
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
                              <span className="image-fallback">Hammer Industrial</span>
                            )}
                          </Link>

                          <div className="quote-item__info">
                            <span className="quote-item__kicker">
                              {product.category.name}
                              {product.partNumber ? ` · ${product.partNumber}` : ""}
                            </span>
                            <h3><Link to={`/products/${product.slug}`}>{product.name}</Link></h3>
                            <div className="quote-item__meta">
                              <span>
                                {product.equipmentBrand ?? "Various"} ·{" "}
                                {product.equipmentModel ?? "Confirm fitment"}
                              </span>
                              {stockLabel && (
                                <span className={`cart-v2__stock cart-v2__stock--${availabilityTone(product.availability)}`}>
                                  {stockLabel}
                                </span>
                              )}
                            </div>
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
                            <span className="quote-item__label">Estimate</span>
                            <strong>
                              {lineTotal !== null
                                ? formatPrice(lineTotal, product.currency)
                                : "Price on request"}
                            </strong>
                            <small>
                              {product.price > 0
                                ? `${formatPrice(product.price, product.currency)} each`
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
                              rows={3}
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
              </section>
            ) : (
              <section className="quote-card" aria-labelledby="quote-source-title">
                <div className="quote-section-head">
                  <div className="quote-section-head__title">
                    <span className="quote-section-head__num">01</span>
                    <div>
                      <h2 id="quote-source-title">What do you need?</h2>
                      <p>
                        Your cart is empty — tell us the part, machine or component you are looking
                        for and our sourcing team will locate it.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="quote-empty">
                  <span className="quote-empty__icon"><CartIcon /></span>
                  <div>
                    <h3>Your parts list is empty</h3>
                    <p>
                      Add parts from the catalogue to request pricing on specific items, or describe
                      a part below.
                    </p>
                  </div>
                  <div className="quote-empty__actions">
                    <Link to="/products" className="ns-btn ns-btn--ghost">Browse products</Link>
                  </div>
                </div>

                <div className="quote-fields quote-fields--spaced">
                  <label className="quote-field">
                    <span>Part number <i>Optional</i></span>
                    <input
                      value={generalPart}
                      onChange={(event) => setGeneralPart(event.target.value)}
                      placeholder="e.g. K3V112DTP"
                    />
                  </label>
                  <label className="quote-field">
                    <span>Machine / model <i>Optional</i></span>
                    <input
                      value={generalMachine}
                      onChange={(event) => setGeneralMachine(event.target.value)}
                      placeholder="e.g. CAT 320D"
                    />
                  </label>
                  <label className="quote-field quote-field--full">
                    <span>Describe the part or service <i>Required</i></span>
                    <textarea
                      rows={4}
                      value={generalMessage}
                      onChange={(event) => {
                        setGeneralMessage(event.target.value);
                        if (fieldErrors.general) {
                          setFieldErrors((current) => ({ ...current, general: "" }));
                        }
                      }}
                      className={fieldErrors.general ? "is-invalid" : ""}
                      aria-invalid={Boolean(fieldErrors.general)}
                      placeholder="Tell us the part name, serial number, quantity and any fitment details you have."
                    />
                    {fieldErrors.general && (
                      <p className="quote-field__error">{fieldErrors.general}</p>
                    )}
                  </label>
                </div>
              </section>
            )}

            <section className="quote-card" aria-labelledby="quote-requirements-title">
              <div className="quote-section-head">
                <div className="quote-section-head__title">
                  <span className="quote-section-head__num">02</span>
                  <div>
                    <h2 id="quote-requirements-title">Your requirements</h2>
                    <p>
                      A few details so our specialists can confirm fitment, freight and lead times.
                    </p>
                  </div>
                </div>
              </div>

              <div className="quote-fields">
                <label className="quote-field">
                  <span>Phone number <i>Required</i></span>
                  <input
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(event) => {
                      setPhone(event.target.value);
                      if (fieldErrors.phone) {
                        setFieldErrors((current) => ({ ...current, phone: "" }));
                      }
                    }}
                    className={fieldErrors.phone ? "is-invalid" : ""}
                    aria-invalid={Boolean(fieldErrors.phone)}
                    placeholder="+1 (555) 000-0000"
                  />
                  {fieldErrors.phone && <p className="quote-field__error">{fieldErrors.phone}</p>}
                </label>

                <label className="quote-field">
                  <span>Company <i>Optional</i></span>
                  <input
                    autoComplete="organization"
                    value={company}
                    onChange={(event) => setCompany(event.target.value)}
                    placeholder="Company or fleet name"
                  />
                </label>

                <label className="quote-field">
                  <span>Delivery location <i>Required</i></span>
                  <input
                    autoComplete="address-level2"
                    value={deliveryLocation}
                    onChange={(event) => {
                      setDeliveryLocation(event.target.value);
                      if (fieldErrors.deliveryLocation) {
                        setFieldErrors((current) => ({ ...current, deliveryLocation: "" }));
                      }
                    }}
                    className={fieldErrors.deliveryLocation ? "is-invalid" : ""}
                    aria-invalid={Boolean(fieldErrors.deliveryLocation)}
                    placeholder="City, province / state, postal code"
                  />
                  {fieldErrors.deliveryLocation && (
                    <p className="quote-field__error">{fieldErrors.deliveryLocation}</p>
                  )}
                </label>

                <label className="quote-field">
                  <span>Required timeline <i>Required</i></span>
                  <select
                    value={timeline}
                    onChange={(event) => {
                      setTimeline(event.target.value);
                      if (fieldErrors.timeline) {
                        setFieldErrors((current) => ({ ...current, timeline: "" }));
                      }
                    }}
                    className={fieldErrors.timeline ? "is-invalid" : ""}
                    aria-invalid={Boolean(fieldErrors.timeline)}
                  >
                    <option value="">Select timeline</option>
                    {TIMELINE_OPTIONS.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                  {fieldErrors.timeline && <p className="quote-field__error">{fieldErrors.timeline}</p>}
                </label>

                <label className="quote-field">
                  <span>Part preference <i>Optional</i></span>
                  <select value={preference} onChange={(event) => setPreference(event.target.value)}>
                    {PREFERENCE_OPTIONS.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                </label>

                <label className="quote-field">
                  <span>Shipping method <i>Optional</i></span>
                  <select value={shipping} onChange={(event) => setShipping(event.target.value)}>
                    {SHIPPING_OPTIONS.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                </label>
              </div>
            </section>

            <section className="quote-card" aria-labelledby="quote-notes-title">
              <div className="quote-section-head">
                <div className="quote-section-head__title">
                  <span className="quote-section-head__num">03</span>
                  <div>
                    <h2 id="quote-notes-title">Notes for the whole request</h2>
                    <p>
                      Share anything that applies to all items — delivery constraints, documentation
                      or deadlines.
                    </p>
                  </div>
                </div>
              </div>

              <div className="quote-fields">
                <label className="quote-field quote-field--full">
                  <span>Additional notes <i>Optional</i></span>
                  <textarea
                    rows={4}
                    value={sharedNote}
                    onChange={(event) => setSharedNote(event.target.value)}
                    placeholder="e.g. Multiple ship-to locations, required certificates, preferred freight carrier, or reference numbers."
                  />
                </label>

                <label className="quote-field quote-field--full">
                  <span>Attach a file <i>Optional</i></span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                    onChange={(event) => setAttachment(event.target.files?.[0] ?? null)}
                  />
                  <small>
                    Photos of serial plates, parts lists or drawings help us confirm the right part.
                    {attachment ? ` Selected: ${attachment.name}` : ""}
                  </small>
                </label>
              </div>
            </section>
          </div>

          <aside className="quote-summary" aria-label="Quote summary">
            <div className="quote-summary__head">
              <span className="quote-summary__eyebrow">Next step</span>
              <h2>Quote summary</h2>
            </div>

            <div className="quote-summary__rows">
              <div className="quote-summary__row">
                <span>Line items</span><strong>{items.length}</strong>
              </div>
              <div className="quote-summary__row">
                <span>Total quantity</span><strong>{items.length ? count : 1}</strong>
              </div>
              <div className="quote-summary__row quote-summary__row--total">
                <span>Estimated subtotal</span>
                <strong>
                  {items.length && allPriced ? formatPrice(pricedTotal, currency) : "On request"}
                </strong>
              </div>
            </div>

            <p className="quote-summary__note">
              No payment is taken online. A specialist confirms fitment, availability, lead times
              and final pricing before you order.
            </p>

            <button
              type="submit"
              className="quote-summary__submit"
              disabled={status === "pending" || authLoading}
              aria-busy={status === "pending"}
            >
              {status === "pending"
                ? "Sending request…"
                : user
                  ? "Send quote request"
                  : "Sign in to send request"}{" "}
              <ArrowRight />
            </button>

            <Link to="/cart" className="quote-summary__secondary">
              <ArrowLeft /> Back to cart
            </Link>

            <ul className="quote-summary__trust">
              <li><ShieldCheck /><span><strong>Fitment checked</strong> before dispatch</span></li>
              <li><CheckIcon /><span><strong>No payment online</strong> — quote first</span></li>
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

      {modalOpen && !user && (
        <div
          className="quote-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quote-auth-title"
        >
          <button
            type="button"
            className="quote-modal__scrim"
            aria-label="Close sign in prompt"
            onClick={() => setModalOpen(false)}
          />
          <div className="quote-modal__card">
            <button
              type="button"
              className="quote-modal__close"
              aria-label="Close sign in prompt"
              onClick={() => setModalOpen(false)}
            >
              <CloseIcon />
            </button>
            <span className="quote-modal__icon" aria-hidden="true"><UserIcon /></span>
            <p className="quote-modal__eyebrow">Account required</p>
            <h2 id="quote-auth-title">Please sign in before requesting a quote</h2>
            <p>
              Quotes are linked to your account so you can track responses, reorder parts and keep
              fitment notes in one place. Your selected parts will stay in your list.
            </p>
            <div className="quote-modal__actions">
              <Link to={loginHref} className="ns-btn ns-btn--primary ns-btn--lg">
                Sign in <ArrowRight />
              </Link>
              <Link to={registerHref} className="ns-btn ns-btn--ghost ns-btn--lg">
                Create an account
              </Link>
            </div>
            <button
              type="button"
              className="quote-modal__later"
              onClick={() => setModalOpen(false)}
            >
              Continue viewing my quote
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
