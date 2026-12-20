import { useState } from "react";
import { api, ApiError } from "@/utils/api.js";
import { FieldError } from "./FieldError.js";
import { Plus } from "../Icons.js";
import type { ApiState } from "@/utils/types.js";

export function CategoryForm({ onCreated }: { onCreated?: () => void }) {
  const [state, setState] = useState<ApiState>({ status: "idle" });
  const [pending, setPending] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPending(true);
    setState({ status: "idle" });
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    try {
      const res = await api.post<{ status: string; message: string }>("/admin/categories", Object.fromEntries(form));
      setState({ status: "success", message: res.message });
      formEl.reset();
      onCreated?.();
    } catch (err) {
      if (err instanceof ApiError) setState({ status: "error", message: err.message, errors: err.errors });
      else setState({ status: "error", message: "Something went wrong." });
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="sd-form ad-category-form">
      {state.message && <div className={`form-message ${state.status}`} role="status">{state.message}</div>}
      <label className="sd-field"><span>Category name</span><input name="name" placeholder="e.g. Hydraulic Components" required /><FieldError errors={state.errors?.name} /></label>
      <label className="sd-field"><span>Description</span><textarea name="description" rows={3} placeholder="What belongs in this category?" required /><FieldError errors={state.errors?.description} /></label>
      <label className="sd-field"><span>Image URL</span><input name="imageUrl" placeholder="https://..." required /><FieldError errors={state.errors?.imageUrl} /></label>
      <button type="submit" className="sd-btn sd-btn-primary wide" disabled={pending} aria-busy={pending}>
        {pending ? "Adding..." : <><Plus className="icon-16" /> Add category</>}
      </button>
    </form>
  );
}
