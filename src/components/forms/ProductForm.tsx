import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/utils/api.js";
import { useAuth } from "@/hooks/auth.js";
import { FieldError } from "./FieldError.js";
import { ArrowRight, Plus, TrashIcon } from "../Icons.js";
import type { ApiState } from "@/utils/types.js";
import type { SpecItem } from "@/utils/utils.js";

export type ProductFormValues = {
  id?: string;
  status?: string;
  name: string;
  summary: string;
  description: string;
  categoryId: string;
  price: string;
  moq: string;
  leadTime: string;
  origin: string;
  images: string[];
  specs: SpecItem[];
  partNumber?: string;
  manufacturer?: string;
  equipmentBrand?: string;
  equipmentModel?: string;
  partType?: string;
  availability?: string;
};

export function ProductForm({
  categories: initialCategories,
  values,
  manualCategoryLoad = false,
  isAdmin = false,
  suppliers = [],
}: {
  categories: { id: string; name: string; isActive?: boolean }[];
  values: ProductFormValues;
  manualCategoryLoad?: boolean;
  isAdmin?: boolean;
  suppliers?: { id: string; label: string }[];
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const supplierQueryKey = ["supplier", user?.id] as const;
  const [state, setState] = useState<ApiState>({ status: "idle" });
  const [pending, setPending] = useState<"draft" | "submit" | null>(null);
  const [existing, setExisting] = useState(values.images);
  const [previews, setPreviews] = useState<{ url: string; name: string }[]>([]);
  const [urlText, setUrlText] = useState("");
  const previewUrls = useRef<string[]>([]);
  const [specs, setSpecs] = useState<SpecItem[]>(
    values.specs.length ? values.specs : [{ label: "", value: "" }, { label: "", value: "" }],
  );
  const [categoryOptions, setCategoryOptions] = useState(initialCategories.filter((category) =>
    category.isActive !== false || category.id === values.categoryId));
  const [selectedCategoryId, setSelectedCategoryId] = useState(values.categoryId);
  const [selectedSupplierId, setSelectedSupplierId] = useState(suppliers[0]?.id ?? "");
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);

  const loadCategories = async () => {
    setCategoriesLoading(true);
    setCategoriesError(null);
    try {
      const response = await api.get<{ categories: { id: string; name: string; is_active?: boolean }[] }>("/categories");
      const next = response.categories.filter((category) => category.is_active !== false);
      setCategoryOptions(next);
      if (!next.some((category) => category.id === selectedCategoryId)) {
        setSelectedCategoryId(next[0]?.id ?? "");
      }
    } catch (error) {
      setCategoriesError(error instanceof ApiError ? error.message : "Couldn't load product categories. Please try again.");
    } finally {
      setCategoriesLoading(false);
    }
  };

  useEffect(() => () => previewUrls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const action = submitter?.value === "draft" ? "draft" : "submit";
    setPending(action);
    setState({ status: "idle" });

    const rawForm = new FormData(e.currentTarget);
    const form = new FormData();

    for (const [key, val] of rawForm.entries()) {
      if (key !== "images" && key !== "existingImages" && key !== "specLabel" && key !== "specValue" && key !== "action") {
        form.append(key, val);
      }
    }
    form.set("action", action);
    if (values.id) form.set("id", values.id);
    if (isAdmin) form.set("supplierId", selectedSupplierId);
    form.set("existingImages", JSON.stringify(existing));

    const fileInput = (e.currentTarget as HTMLFormElement).querySelector<HTMLInputElement>('input[name="images"]');
    if (fileInput?.files) {
      for (const file of Array.from(fileInput.files)) {
        form.append("images", file);
      }
    }
    if (urlText.trim()) form.set("imageUrls", urlText);

    specs.forEach((spec) => {
      if (spec.label.trim() || spec.value.trim()) {
        form.append("specLabel", spec.label);
        form.append("specValue", spec.value);
      }
    });

    try {
      if (values.id) {
        await api.putForm<{ status: string }>(`/products/${values.id}`, form);
        await queryClient.invalidateQueries({ queryKey: supplierQueryKey });
        navigate(action === "draft" ? "/dashboard/products?draftSaved=1" : "/dashboard/products?updated=1");
      } else if (isAdmin) {
        await api.postForm<{ status: string }>("/admin/products", form);
        await queryClient.invalidateQueries({ queryKey: supplierQueryKey });
        navigate(action === "draft" ? "/admin/products?draftSaved=1" : "/admin/products?created=1");
      } else {
        await api.postForm<{ status: string }>("/products", form);
        await queryClient.invalidateQueries({ queryKey: supplierQueryKey });
        navigate(action === "draft" ? "/dashboard/products?draftSaved=1" : "/dashboard/products?submitted=1");
      }
    } catch (err) {
      if (err instanceof ApiError) setState({ status: "error", message: err.message, errors: err.errors });
      else setState({ status: "error", message: "Something went wrong. Please try again." });
      setPending(null);
    }
  };

  const removePreview = (url: string) => {
    URL.revokeObjectURL(url);
    previewUrls.current = previewUrls.current.filter((u) => u !== url);
    setPreviews((curr) => curr.filter((p) => p.url !== url));
  };

  const canSaveDraft = !values.id || values.status === "DRAFT" || values.status === "REJECTED";

  return (
    <form onSubmit={handleSubmit} className="product-form sd-product-form" noValidate={false}>
      {state.message && <div className={`form-message ${state.status}`} role="alert">{state.message}</div>}

      <div className="product-form-layout">
        <div className="product-form-main">
          <section className="form-section">
            <div className="form-section-head">
              <span>01</span>
              <div><h2>Product identity</h2><p>Name the part and map it to the machines it fits.</p></div>
            </div>
            <label className="field">
              <span>Product name *</span>
              <input name="name" defaultValue={values.name} placeholder="e.g. K3V112DTP Hydraulic Pump" required />
              <small className="sd-hint">Use the exact part name buyers are likely to search for.</small>
              <FieldError errors={state.errors?.name} />
            </label>
            <div className="form-row three">
              <label className="field">
                <span>Part number / SKU</span>
                <input name="partNumber" defaultValue={values.partNumber ?? ""} placeholder="e.g. K3V112DTP-9N" />
                <FieldError errors={state.errors?.partNumber} />
              </label>
              <label className="field">
                <span>Manufacturer / brand</span>
                <input name="manufacturer" defaultValue={values.manufacturer ?? ""} placeholder="e.g. Kawasaki" />
                <FieldError errors={state.errors?.manufacturer} />
              </label>
              <label className="field">
                <span>Part type</span>
                <input name="partType" defaultValue={values.partType ?? ""} placeholder="e.g. Hydraulic pump" />
                <FieldError errors={state.errors?.partType} />
              </label>
            </div>
            <div className="form-row three">
              <label className="field">
                <span>Category *</span>
                <select
                  name="categoryId"
                  value={selectedCategoryId}
                  onChange={(e) => setSelectedCategoryId(e.target.value)}
                  required
                  disabled={manualCategoryLoad && !categoryOptions.length}
                >
                  <option value="">{manualCategoryLoad && !categoryOptions.length ? "Load categories first" : "Select a category"}</option>
                  {categoryOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                {manualCategoryLoad && (
                  <div className="sd-category-load">
                    <button
                      type="button"
                      className="sd-btn sd-btn-ghost sd-btn-sm"
                      onClick={loadCategories}
                      disabled={categoriesLoading}
                    >
                      {categoriesLoading ? "Loading categories…" : categoryOptions.length ? "Reload Categories" : "Load Categories"}
                    </button>
                    {categoriesError && <small className="sd-error-text" role="alert">{categoriesError}</small>}
                  </div>
                )}
                <FieldError errors={state.errors?.categoryId} />
              </label>
              <label className="field">
                <span>Machine brand</span>
                <input name="equipmentBrand" defaultValue={values.equipmentBrand ?? ""} placeholder="e.g. Komatsu" />
                <FieldError errors={state.errors?.equipmentBrand} />
              </label>
              <label className="field">
                <span>Machine model</span>
                <input name="equipmentModel" defaultValue={values.equipmentModel ?? ""} placeholder="e.g. PC200-8" />
                <FieldError errors={state.errors?.equipmentModel} />
              </label>
            </div>
            {isAdmin && (
              <label className="field">
                <span>Supplier *</span>
                <select
                  name="supplierId"
                  value={selectedSupplierId}
                  onChange={(e) => setSelectedSupplierId(e.target.value)}
                  required
                >
                  <option value="">Select a supplier</option>
                  {suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.label}</option>)}
                </select>
                <FieldError errors={state.errors?.supplierId} />
              </label>
            )}
            <label className="field">
              <span>Short summary *</span>
              <input name="summary" defaultValue={values.summary} maxLength={180} placeholder="One precise sentence for the catalogue." required />
              <small className="sd-hint">Up to 180 characters. This appears at the top of your listing.</small>
              <FieldError errors={state.errors?.summary} />
            </label>
            <label className="field">
              <span>Full description *</span>
              <textarea name="description" rows={6} defaultValue={values.description} placeholder="Application, fitment, materials, condition and included components." required />
              <small className="sd-hint">Explain the application, fitment, condition and what is included.</small>
              <FieldError errors={state.errors?.description} />
            </label>
          </section>

          <section className="form-section">
            <div className="form-section-head">
              <span>02</span>
              <div><h2>Pricing &amp; availability</h2><p>Commercial terms buyers use to evaluate your offer.</p></div>
            </div>
            <div className="form-row three">
              <label className="field">
                <span>Unit price (CAD) *</span>
                <input name="price" type="number" inputMode="decimal" min="0" step="0.01" defaultValue={values.price} required />
                <small className="sd-hint">Price per unit in Canadian dollars.</small>
                <FieldError errors={state.errors?.price} />
              </label>
              <label className="field">
                <span>Minimum order *</span>
                <input name="moq" type="number" inputMode="numeric" min="1" defaultValue={values.moq} required />
                <FieldError errors={state.errors?.moq} />
              </label>
              <label className="field">
                <span>Availability</span>
                <select name="availability" defaultValue={values.availability ?? "IN_STOCK"}>
                  <option value="IN_STOCK">In stock</option>
                  <option value="LIMITED">Limited stock</option>
                  <option value="ON_REQUEST">Available on request</option>
                </select>
              </label>
            </div>
            <div className="form-row two">
              <label className="field">
                <span>Lead time *</span>
                <input name="leadTime" defaultValue={values.leadTime} placeholder="e.g. 6–8 weeks" required />
                <small className="sd-hint">Typical dispatch time after an order is confirmed.</small>
                <FieldError errors={state.errors?.leadTime} />
              </label>
              <label className="field">
                <span>Country of origin</span>
                <input name="origin" defaultValue={values.origin} placeholder="e.g. Canada" />
                <FieldError errors={state.errors?.origin} />
              </label>
            </div>
          </section>

          <section className="form-section">
            <div className="form-section-head">
              <span>03</span>
              <div><h2>Product media</h2><p>Upload up to eight images, or paste links below.</p></div>
            </div>
            <label className="upload-zone">
              <input
                type="file"
                name="images"
                accept="image/*"
                multiple
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []).slice(0, Math.max(0, 8 - existing.length));
                  previewUrls.current.forEach((u) => URL.revokeObjectURL(u));
                  const next = files.map((f) => ({ url: URL.createObjectURL(f), name: f.name }));
                  previewUrls.current = next.map((p) => p.url);
                  setPreviews(next);
                }}
              />
              <span className="upload-icon"><Plus className="icon-20" /></span>
              <strong>Choose product images</strong>
              <small>JPG, PNG or WebP · up to 5 MB each · up to 8 images</small>
              <span className="sd-upload-count">{existing.length + previews.length} of 8 added</span>
            </label>

            {(existing.length > 0 || previews.length > 0) && (
              <div className="image-preview-grid">
                {existing.map((img) => (
                  <div className="image-preview" key={img}>
                    <img src={img} alt="Existing product image" style={{ objectFit: "cover", width: "100%", height: "100%", position: "absolute", inset: 0 }} />
                    <button
                      type="button"
                      className="image-preview-remove"
                      onClick={() => setExisting((curr) => curr.filter((x) => x !== img))}
                      aria-label="Remove image"
                    >
                      <TrashIcon className="icon-14" />
                    </button>
                  </div>
                ))}
                {previews.map((p) => (
                  <div className="image-preview" key={p.url}>
                    <img src={p.url} alt={p.name} style={{ objectFit: "cover", width: "100%", height: "100%" }} />
                    <button
                      type="button"
                      className="image-preview-remove"
                      onClick={() => removePreview(p.url)}
                      aria-label="Remove new image"
                    >
                      <TrashIcon className="icon-14" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <label className="field">
              <span>Or add image links</span>
              <textarea
                name="imageUrls"
                rows={3}
                value={urlText}
                onChange={(e) => setUrlText(e.target.value)}
                placeholder="One URL per line"
              />
            </label>
          </section>

          <section className="form-section">
            <div className="form-section-head">
              <span>04</span>
              <div><h2>Specifications</h2><p>Measurable facts reviewers and buyers can compare.</p></div>
            </div>
            <div className="spec-rows">
              {specs.map((spec, i) => (
                <div className="spec-row" key={i}>
                  <input
                    name="specLabel"
                    value={spec.label}
                    placeholder="Label"
                    aria-label={`Specification ${i + 1} label`}
                    onChange={(e) => setSpecs((curr) => curr.map((s, si) => si === i ? { ...s, label: e.target.value } : s))}
                  />
                  <input
                    name="specValue"
                    value={spec.value}
                    placeholder="Value"
                    aria-label={`Specification ${i + 1} value`}
                    onChange={(e) => setSpecs((curr) => curr.map((s, si) => si === i ? { ...s, value: e.target.value } : s))}
                  />
                  <button type="button" onClick={() => setSpecs((curr) => curr.filter((_, si) => si !== i))} aria-label={`Remove specification ${i + 1}`}>×</button>
                </div>
              ))}
            </div>
            <button type="button" className="add-spec" onClick={() => setSpecs((curr) => [...curr, { label: "", value: "" }])}>
              <Plus className="icon-16" /> Add specification
            </button>
          </section>
        </div>

        <aside className="product-form-aside">
          <div className="side-card side-card-dark">
            <span className="section-number">Before you submit</span>
            <h3>Give the reviewer the whole picture.</h3>
            <ul className="checklist">
              <li>Clear, unretouched product images</li>
              <li>Complete material and dimension data</li>
              <li>Accurate machine fitment details</li>
              <li>Realistic pricing and lead time</li>
            </ul>
            <p>Submitted products stay private until an administrator approves them.</p>
          </div>
          <div className="side-card sd-submit-card">
            <span className="section-number">Publishing options</span>
            <p>
              {values.id
                ? "Saving a draft keeps the listing private. Submitting sends it to the admin review queue."
                : isAdmin
                  ? "Save a draft to finish later, or publish it immediately to the live catalogue."
                  : "Save a draft to finish later, or submit now to enter the admin review queue."}
            </p>
            <div className="sd-form-actions">
              {canSaveDraft && (
                <button type="submit" name="action" value="draft" formNoValidate className="sd-btn sd-btn-ghost wide" disabled={pending !== null}>
                  {pending === "draft" ? "Saving draft…" : "Save as Draft"}
                </button>
              )}
              <button type="submit" name="action" value="submit" className="sd-btn sd-btn-primary wide sd-btn-lg" disabled={pending !== null} aria-busy={pending === "submit"}>
                {pending === "submit"
                  ? isAdmin ? "Publishing…" : "Submitting…"
                  : isAdmin ? (values.id ? "Save & Publish" : "Publish Product") : values.id ? "Save & Submit for Approval" : "Submit for Approval"} <ArrowRight className="sd-icon" />
              </button>
            </div>
            <Link to={isAdmin ? "/admin/products" : "/dashboard/products"} className="sd-form-cancel">
              Cancel and return to products
            </Link>
          </div>
        </aside>
      </div>
    </form>
  );
}
