import { Link } from "react-router-dom";
import { PageHero } from "@/components/site/PageKit.js";
import { companyInfo } from "@/utils/siteData.js";

const updated = "December 2026";

export function PrivacyPage() {
  return (
    <div className="pg-page">
      <PageHero
        eyebrow="Legal"
        title={<>Privacy <em>policy.</em></>}
        intro="This policy explains what information Northstar Industrial Parts & Supply collects, how we use it, and the choices available to you."
        crumbs={[{ label: "Privacy policy" }]}
      />
      <section className="pg-section">
        <div className="ns-container">
          <div className="pg-prose">
            <p className="pg-meta"><span>Last updated: {updated}</span><span>{companyInfo.name}</span></p>

            <h2>Overview</h2>
            <p>
              We collect only the information we need to respond to enquiries, provide quotes and supply parts. We do not
              sell customer data. This policy applies to our website and to enquiries made through our quote and contact
              forms.
            </p>

            <h2>Information we collect</h2>
            <ul>
              <li>Contact details you provide, such as your name, email address, phone number and company.</li>
              <li>Request details, including part numbers, equipment models, quantities and delivery location.</li>
              <li>Files you choose to upload, such as photos, part lists or serial-plate images.</li>
              <li>Basic technical information needed to operate the site securely.</li>
            </ul>

            <h2>How we use information</h2>
            <ul>
              <li>To identify parts, confirm fitment and prepare quotes.</li>
              <li>To communicate about enquiries, orders and delivery.</li>
              <li>To improve our catalogue, sourcing and customer support.</li>
              <li>To meet legal, tax and record-keeping obligations.</li>
            </ul>

            <h2>Sharing</h2>
            <p>
              We may share limited details with manufacturers, suppliers or logistics partners where needed to source a
              part or deliver an order. We require those partners to use the information only for that purpose.
            </p>

            <h2>Browser storage</h2>
            <p>
              This demonstration site may store a quote list and session information in your browser&apos;s local storage so
              that your selections persist between visits. You can clear this data at any time through your browser
              settings.
            </p>

            <h2>Your choices</h2>
            <p>
              You may request access to, correction of, or deletion of the personal information you have provided by
              contacting us. We will respond in line with applicable privacy law.
            </p>

            <h2>Security</h2>
            <p>
              We use reasonable technical and organizational measures to protect the information we hold. No method of
              transmission or storage is completely secure, but we work to safeguard your data.
            </p>

            <h2>Contact</h2>
            <p>
              For privacy questions, contact us at <a href={companyInfo.emailHref}>{companyInfo.email}</a> or{" "}
              <a href={companyInfo.phoneHref}>{companyInfo.phone}</a>. See also our{" "}
              <Link to="/terms">Terms &amp; Conditions</Link>.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="pg-page">
      <PageHero
        eyebrow="Legal"
        title={<>Terms &amp; <em>conditions.</em></>}
        intro="These terms explain how you may use this website and how quotes, orders and product information are handled."
        crumbs={[{ label: "Terms & conditions" }]}
      />
      <section className="pg-section">
        <div className="ns-container">
          <div className="pg-prose">
            <p className="pg-meta"><span>Last updated: {updated}</span><span>{companyInfo.name}</span></p>

            <h2>Agreement</h2>
            <p>
              By using this website you agree to these terms. If you do not agree, please do not use the site. We may
              update these terms from time to time and will post the current version here.
            </p>

            <h2>Use of the site</h2>
            <p>
              Use the site lawfully and provide accurate contact and request details. Do not attempt to disrupt the site,
              scrape it at scale, or use it to submit false or misleading enquiries.
            </p>

            <h2>Product information</h2>
            <p>
              Product descriptions, part numbers and compatibility notes are provided for identification and are not a
              guarantee of fitment. Equipment applications can vary by model, serial number and configuration. Always
              confirm fitment with our specialists before ordering.
            </p>

            <h2>Quotes and pricing</h2>
            <p>
              Submitting a request does not create an order. Quotes are subject to availability, confirmation of fitment
              and current pricing. Quoted prices may change if requirements, quantities or lead times change.
            </p>

            <h2>Orders, shipping and returns</h2>
            <ul>
              <li>Orders are confirmed only after availability and fitment are verified.</li>
              <li>Dispatch timing depends on stock, sourcing and delivery location.</li>
              <li>Returns may be requested for eligible, unused items in accordance with the terms confirmed at order time.</li>
              <li>Report damaged or incorrect deliveries promptly so we can resolve them.</li>
            </ul>

            <h2>Brand names and trademarks</h2>
            <p>
              Equipment and manufacturer names are used for identification only. Their use does not imply affiliation,
              partnership or endorsement by the brand owners.
            </p>

            <h2>Intellectual property</h2>
            <p>
              The content, layout and branding of this site are owned by or licensed to {companyInfo.name}. You may not
              reproduce or redistribute them without permission.
            </p>

            <h2>Limitation of liability</h2>
            <p>
              To the extent permitted by law, we are not liable for indirect or consequential loss arising from use of
              this website. Nothing in these terms limits liability that cannot be limited by law.
            </p>

            <h2>Governing law</h2>
            <p>
              These terms are governed by the laws of Alberta, Canada, and the applicable laws of Canada, without regard
              to conflict-of-law rules.
            </p>

            <h2>Contact</h2>
            <p>
              Questions about these terms? Contact us at <a href={companyInfo.emailHref}>{companyInfo.email}</a> or{" "}
              <a href={companyInfo.phoneHref}>{companyInfo.phone}</a>. See also our{" "}
              <Link to="/privacy">Privacy Policy</Link>.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
