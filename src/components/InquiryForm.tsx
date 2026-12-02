import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api, ApiError } from "@/utils/api.js";
import { FieldError } from "./forms/FieldError.js";
import { ArrowRight } from "./Icons.js";
import type { ApiState } from "@/utils/types.js";
import type { CurrentUser } from "@/hooks/auth.js";

type Viewer = Pick<CurrentUser, "name" | "email" | "company"> | null;

export function InquiryForm({
  productId,
  productSlug,
  productName,
  viewer,
}: {
  productId: string;
  productSlug: string;
  productName: string;
  viewer: Viewer;
}) {
  const [state, setState] = useState<ApiState>({ status: "idle" });
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === "success") formRef.current?.reset();
  }, [state.status]);

  if (!viewer) {
    return (
      <div className="inquiry-gate">
        <p>Sign in with a buyer account to send this inquiry directly to the supplier.</p>
        <Link to={`/login?next=/products/${productSlug}`} className="button-dark wide">
          Sign in to inquire <ArrowRight className="icon-16" />
        </Link>
        <Link to="/register?role=BUYER" className="text-link">Create a buyer account</Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPending(true);
    setState({ status: "idle" });
    const form = new FormData(e.currentTarget);
    form.set("productId", productId);
    try {
      const res = await api.post<{ status: string; message: string }>("/inquiries", Object.fromEntries(form));
      setState({ status: "success", message: res.message });
    } catch (err) {
      if (err instanceof ApiError) setState({ status: "error", message: err.message, errors: err.errors });
      else setState({ status: "error", message: "Something went wrong." });
    } finally {
      setPending(false);
    }
  };

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="inquiry-form">
      {state.message && <div className={`form-message ${state.status}`} role="status">{state.message}</div>}
      <div className="form-row">
        <label className="field">
          <span>Name</span>
          <input name="name" defaultValue={viewer.name} required />
          <FieldError errors={state.errors?.name} />
        </label>
        <label className="field">
          <span>Email</span>
          <input name="email" type="email" defaultValue={viewer.email} required />
          <FieldError errors={state.errors?.email} />
        </label>
      </div>
      <div className="form-row">
        <label className="field">
          <span>Company</span>
          <input name="company" defaultValue={viewer.company ?? ""} />
        </label>
        <label className="field">
          <span>Quantity</span>
          <input name="quantity" type="number" min="1" placeholder="Units" />
          <FieldError errors={state.errors?.quantity} />
        </label>
      </div>
      <label className="field">
        <span>Your note about {productName}</span>
        <textarea name="message" rows={4} placeholder="Tell the supplier about your project, timeline and requirements." required />
        <FieldError errors={state.errors?.message} />
      </label>
      <button type="submit" className="button-dark wide" disabled={pending} aria-busy={pending}>
        {pending ? "Sending…" : "Send inquiry"} <ArrowRight className="icon-16" />
      </button>
      <p className="form-note">Your details are shared only with the supplier of this product.</p>
    </form>
  );
}
