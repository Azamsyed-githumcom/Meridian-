import { Link } from "react-router-dom";
import { companyInfo } from "@/utils/siteData.js";

export function CheckoutPage() {
  return (
    <div className="pg-page">
      <div className="ns-container pg-notfound">
        <span className="ns-eyebrow"><span />Quote submitted</span>
        <h1>Request <em>received.</em></h1>
        <p>
          Thanks — your request has been received. A parts specialist will review the details and reply with
          availability, fitment notes and pricing. If you need to add anything, call {companyInfo.phone}.
        </p>
        <div className="pg-hero__actions">
          <Link to="/products" className="ns-btn ns-btn--primary">Browse products</Link>
          <Link to="/contact" className="ns-btn ns-btn--ghost">Contact us</Link>
        </div>
      </div>
    </div>
  );
}
