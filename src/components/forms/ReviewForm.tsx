import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, ApiError } from "@/utils/api.js";
import { FieldError } from "./FieldError.js";
import { ArrowRight } from "../Icons.js";
import type { ApiState } from "@/utils/types.js";

export function ReviewForm({ productId, productName }: { productId: string; productName: string }) {
  const navigate = useNavigate();
  const [state, setState] = useState<ApiState>({ status: "idle" });
  const [pending, setPending] = useState(false);
  const [decision, setDecision] = useState<"APPROVE" | "REJECT">("APPROVE");
  const [reason, setReason] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPending(true);
    setState({ status: "idle" });
    try {
      const res = await api.post<{ status: string; decision: string }>(
        `/admin/reviews/${productId}/decision`,
        { decision, reason },
      );
      navigate(`/admin/reviews?decision=${res.decision}`);
    } catch (err) {
      if (err instanceof ApiError) setState({ status: "error", message: err.message, errors: err.errors });
      else setState({ status: "error", message: "Something went wrong." });
      setPending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="review-form">
      {state.message && <div className={`form-message ${state.status}`} role="status">{state.message}</div>}

      <fieldset className="decision-options">
        <legend>Decision</legend>
        <label className={decision === "APPROVE" ? "active approve" : ""}>
          <input type="radio" name="decision" value="APPROVE" checked={decision === "APPROVE"} onChange={() => setDecision("APPROVE")} />
          <strong>Approve</strong>
          <small>Publish to the catalogue</small>
        </label>
        <label className={decision === "REJECT" ? "active reject" : ""}>
          <input type="radio" name="decision" value="REJECT" checked={decision === "REJECT"} onChange={() => setDecision("REJECT")} />
          <strong>Request changes</strong>
          <small>Return with clear feedback</small>
        </label>
      </fieldset>

      {decision === "REJECT" ? (
        <label className="field">
          <span>Reason for return</span>
          <textarea
            name="reason"
            rows={5}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Explain what needs to change. This is shown to the supplier."
            required
          />
          <FieldError errors={state.errors?.reason} />
        </label>
      ) : (
        <div className="approval-note">
          <strong>{productName}</strong> will become visible to buyers immediately after approval.
        </div>
      )}

      <button
        type="submit"
        className={decision === "REJECT" ? "button-danger wide" : "button-dark wide"}
        disabled={pending}
        aria-busy={pending}
      >
        {pending ? "Recording…" : decision === "REJECT" ? "Send back with feedback" : "Approve & publish"}{" "}
        <ArrowRight className="icon-16" />
      </button>
    </form>
  );
}
