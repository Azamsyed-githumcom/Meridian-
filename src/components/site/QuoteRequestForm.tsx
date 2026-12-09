import { useState } from "react";
import { api, ApiError } from "@/utils/api.js";
import { ArrowRight } from "../Icons.js";

export function QuoteRequestForm({
  productId = "general-quote",
  partNumber,
  machine,
  submitLabel = "Request a quote",
  messagePlaceholder = "Tell us your machine model, serial number, quantity and delivery location.",
}: {
  productId?: string;
  partNumber?: string;
  machine?: string;
  submitLabel?: string;
  messagePlaceholder?: string;
}) {
  const [state, setState] = useState<{ status: "idle" | "success" | "error"; message?: string }>({ status: "idle" });
  const [pending, setPending] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setPending(true);
    setState({ status: "idle" });
    const data = new FormData(form);
    data.set("productId", productId);
    if (machine) data.set("machine", machine);
    try {
      const res = await api.postForm<{ message?: string }>("/inquiries", data);
      setState({ status: "success", message: res.message ?? "Quote request received. A parts specialist will respond shortly." });
      form.reset();
    } catch (err) {
      setState({
        status: "error",
        message: err instanceof ApiError ? err.message : "Something went wrong. Please try again or call our team.",
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <form className="pg-form" onSubmit={submit}>
      {state.message && (
        <div className={`pg-form__${state.status === "success" ? "success" : "error"}`} role="status">
          {state.message}
        </div>
      )}
      <div className="pg-row">
        <label className="pg-field">
          <span>Name</span>
          <input name="name" autoComplete="name" required />
        </label>
        <label className="pg-field">
          <span>Work email</span>
          <input name="email" type="email" autoComplete="email" required />
        </label>
      </div>
      <div className="pg-row">
        <label className="pg-field">
          <span>Phone</span>
          <input name="phone" type="tel" autoComplete="tel" required />
        </label>
        <label className="pg-field">
          <span>Company</span>
          <input name="company" autoComplete="organization" />
        </label>
      </div>
      <div className="pg-row">
        <label className="pg-field">
          <span>Part number / equipment</span>
          <input name="partNumber" defaultValue={partNumber ?? ""} placeholder="e.g. K3V112DTP / CAT 320D" />
        </label>
        <label className="pg-field">
          <span>Quantity</span>
          <input name="quantity" type="number" min="1" placeholder="Units" />
        </label>
      </div>
      <label className="pg-field">
        <span>What can we help you find?</span>
        <textarea name="message" rows={5} required placeholder={messagePlaceholder} />
      </label>
      <label className="pg-field">
        <span>Upload files (optional)</span>
        <input name="attachment" type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" />
        <small>Photos, part lists and serial-plate images accepted.</small>
      </label>
      <button type="submit" className="pg-form__submit" disabled={pending} aria-busy={pending}>
        {pending ? "Sending…" : submitLabel} <ArrowRight className="icon-16" />
      </button>
      <p className="pg-form__note">A parts specialist will review your request and reply with availability, fitment notes and pricing.</p>
    </form>
  );
}
