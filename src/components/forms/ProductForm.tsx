import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, ApiError } from "@/utils/api.js";
import { FieldError } from "./FieldError.js";
import { ArrowRight, Plus } from "../Icons.js";
import type { ApiState } from "@/utils/types.js";
import type { SpecItem } from "@/utils/utils.js";

export type ProductFormValues = {
  id?: string;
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
};

export function ProductForm({
  categories,
  values,
}: {
  categories: { id: string; name: string }[];
  values: ProductFormValues;
}) {
  const navigate = useNavigate();
  const [state, setState] = useState<ApiState>({ status: "idle" });
  const [pending, setPending] = useState(false);
  const [existing, setExisting] = useState(values.images);
  const [previews, setPreviews] = useState<{ url: string; name: string }[]>([]);
  const previewUrls = useRef<string[]>([]);
  const [specs, setSpecs] = useState<SpecItem[]>(
    values.specs.length ? values.specs : [{ label: "", value: "" }, { label: "", value: "" }],
  );

  useEffect(() => () => previewUrls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPending(true);
    setState({ status: "idle" });

    const rawForm = new FormData(e.currentTarget);
    const form = new FormData();

    // Core fields
    for (const [key, val] of rawForm.entries()) {
      if (key !== "images" && key !== "existingImages" && key !== "specLabel" && key !== "specValue") {
        form.append(key, val);
      }
    }
    if (values.id) form.set("id", values.id);

    // Existing images
    form.set("existingImages", JSON.stringify(existing));

    // New image files
    const fileInput = (e.currentTarget as HTMLFormElement).querySelector<HTMLInputElement>('input[name="images"]');
    if (fileInput?.files) {
      for (const file of Array.from(fileInput.files)) {
        form.append("images", file);
      }
    }

    // Image URLs
    const urlsValue = rawForm.get("imageUrls");
    if (urlsValue) form.set("imageUrls", String(urlsValue));

    // Specs
    specs.forEach((spec) => {
      form.append("specLabel", spec.label);
      form.append("specValue", spec.value);
    });

    try {
      if (values.id) {
        await api.putForm<{ status: string }>(`/products/${values.id}`, form);
        navigate("/dashboard/products?updated=1");
      } else {
        await api.postForm<{ status: string }>("/products", form);
        navigate("/dashboard/products?submitted=1");
      }
    } catch (err) {
      if (err instanceof ApiError) setState({ status: "error", message: err.message, errors: err.errors });
      else setState({ status: "error", message: "Something went wrong. Please try again." });
      setPending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="product-form">
      {state.message && <div className={`form-message ${state.status}`} role="status">{state.message}</div>}

      <div className="product-form-layout">
        <div className="product-form-main">
          <section className="form-section">
            <div className="form-section-head"><span>01</span><div><h2>The product</h2><p>How it appears in the public catalogue.</p></div></div>
            <label className="field">
              <span>Product name</span>
              <input name="name" defaultValue={values.name} placeholder="e.g. K3V112DTP Hydraulic Pump" required />
              <FieldError errors={state.errors?.name} />
            </label>
            <label className="field">
              <span>Short summary</span>
              <input name="summary" defaultValue={values.summary} maxLength={180} placeholder="One precise sentence for the catalogue." required />
              <FieldError errors={state.errors?.summary} />
            </label>
            <label className="field">
              <span>Full description</span>
              <textarea name="description" rows={6} defaultValue={values.description} placeholder="Application, fitment, materials, condition and included components." required />
              <FieldError errors={state.errors?.description} />
            </label>
            <label className="field">
              <span>Category</span>
              <select name="categoryId" defaultValue={values.categoryId} required>
                <option value="">Select a category</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <FieldError errors={state.errors?.categoryId} />
            </label>
          </section>

          <section className="form-section">
            <div className="form-section-head"><span>02</span><div><h2>Commercial detail</h2><p>What a buyer needs before making contact.</p></div></div>
            <div className="form-row three">
              <label className="field"><span>Unit price (CAD)</span><input name="price" type="number" min="0" step="0.01" defaultValue={values.price} required /><FieldError errors={state.errors?.price} /></label>
              <label className="field"><span>Minimum order</span><input name="moq" type="number" min="1" defaultValue={values.moq} required /><FieldError errors={state.errors?.moq} /></label>
              <label className="field"><span>Lead time</span><input name="leadTime" defaultValue={values.leadTime} placeholder="6–8 weeks" required /><FieldError errors={state.errors?.leadTime} /></label>
            </div>
            <label className="field"><span>Country of origin</span><input name="origin" defaultValue={values.origin} placeholder="e.g. Canada" /><FieldError errors={state.errors?.origin} /></label>
          </section>

          <section className="form-section">
            <div className="form-section-head"><span>03</span><div><h2>Photography</h2><p>Upload up to six images, or paste links below.</p></div></div>
            <label className="upload-zone">
              <input
                type="file"
                name="images"
                accept="image/*"
                multiple
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []).slice(0, 6);
                  previewUrls.current.forEach((u) => URL.revokeObjectURL(u));
                  const next = files.map((f) => ({ url: URL.createObjectURL(f), name: f.name }));
                  previewUrls.current = next.map((p) => p.url);
                  setPreviews(next);
                }}
              />
              <span className="upload-icon"><Plus className="icon-20" /></span>
              <strong>Choose product images</strong>
              <small>JPG, PNG or WebP · up to 5 MB each</small>
            </label>

            {(existing.length > 0 || previews.length > 0) && (
              <div className="image-preview-grid">
                {existing.map((img) => (
                  <label className="image-preview" key={img}>
                    <img src={img} alt="Existing product image" style={{ objectFit: "cover", width: "100%", height: "100%", position: "absolute", inset: 0 }} />
                    <input
                      type="checkbox"
                      checked
                      onChange={(e) =>
                        setExisting((curr) =>
                          e.target.checked ? [...curr, img] : curr.filter((x) => x !== img),
                        )
                      }
                      aria-label="Keep this image"
                    />
                    <span>Keep</span>
                  </label>
                ))}
                {previews.map((p) => (
                  <div className="image-preview" key={p.url}>
                    <img src={p.url} alt={p.name} style={{ objectFit: "cover", width: "100%", height: "100%" }} />
                    <span>New</span>
                  </div>
                ))}
              </div>
            )}

            <label className="field">
              <span>Or add image links</span>
              <textarea name="imageUrls" rows={3} placeholder="One URL per line" />
            </label>
          </section>

          <section className="form-section">
            <div className="form-section-head"><span>04</span><div><h2>Specifications</h2><p>Measurable facts reviewers and buyers can compare.</p></div></div>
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
              <li>Realistic pricing and lead time</li>
              <li>Accurate category and origin</li>
            </ul>
            <p>Submitted products are private until an administrator approves them.</p>
          </div>
          <div className="side-card">
            <span className="section-number">Submission status</span>
            <p>{values.id ? "Resubmitting will return this product to review. If it was published, it will be hidden until approved again." : "This product will enter the review queue. You can track its status from your products list."}</p>
            <button type="submit" className="button-dark wide" disabled={pending} aria-busy={pending}>
              {pending ? "Submitting…" : values.id ? "Save & resubmit" : "Submit for review"} <ArrowRight className="icon-16" />
            </button>
            <Link to="/dashboard/products" className="text-link">Cancel</Link>
          </div>
        </aside>
      </div>
    </form>
  );
}
