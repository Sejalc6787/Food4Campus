import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/legal-document";

export const metadata: Metadata = {
  title: "Food4Campus Terms & Conditions",
  description: "Food4Campus terms and conditions.",
};

const termsAndConditions = `
# Food4Campus Terms & Conditions

Welcome to Food4Campus. These Terms & Conditions govern your access to and use of the Food4Campus mobile application, website, and related services. Food4Campus is operated by **Launchly Software Pvt Ltd**.

By creating an account or using Food4Campus, you agree to these Terms & Conditions.

---

# 1. Eligibility

You must be at least **18 years of age** to create an account and place orders through Food4Campus.

If you are under 18, you may use Food4Campus only under the supervision of a parent or legal guardian.

---

# 2. User Account

To use Food4Campus, you may be required to create an account.

You agree to:

* Provide accurate and complete information.
* Keep your mobile number and account details updated.
* Maintain the confidentiality of your account.
* Be responsible for all activities under your account.

Food4Campus reserves the right to suspend or terminate accounts that contain false information or violate these Terms.

---

# 3. Food Orders

Customers may browse restaurants, select food items, and place orders through the Food4Campus platform.

Order confirmation is subject to:

* Restaurant acceptance.
* Item availability.
* Serviceability of the delivery location.
* Successful payment (where applicable).

Food4Campus does not guarantee that every order will be accepted.

---

# 4. Pricing

Prices displayed in the app are provided by restaurant partners.

Additional charges may include:

* Delivery Fee
* Platform Fee
* Taxes (GST)
* Packaging Charges
* Surge Charges (if applicable)

The total payable amount will be displayed before order confirmation.

---

# 5. Payments

Customers may pay using available payment methods, including:

* UPI
* Debit Card
* Credit Card
* Net Banking
* Wallets
* Cash on Delivery (where available)

Payments are processed by secure third-party payment providers.

---

# 6. Order Cancellation

## By Customer

Orders may only be cancelled before the restaurant begins preparing the food.

Once preparation has started, cancellation may not be permitted and charges may apply.

## By Restaurant

Restaurants may cancel an order due to:

* Item unavailability
* Technical issues
* Operational reasons
* Unexpected circumstances

## By Food4Campus

Food4Campus reserves the right to cancel any order if:

* Fraud is suspected.
* Incorrect pricing is displayed due to technical error.
* Delivery is not possible.
* The order violates these Terms.

---

# 7. Refund Policy

Refunds may be provided in situations including:

* Payment deducted but order not placed.
* Restaurant cancelled the order.
* Delivery could not be completed.
* Wrong or missing items (subject to verification).
* Duplicate payment.

Approved refunds will be processed to the original payment method or another method permitted by Food4Campus.

Refund timelines depend on the payment provider and banking system.

---

# 8. Delivery

Estimated delivery times are approximate and may vary due to:

* Traffic
* Weather conditions
* Restaurant preparation time
* Rider availability
* Festivals or public events

Food4Campus is not liable for delays caused by circumstances beyond its reasonable control.

---

# 9. Customer Responsibilities

Customers agree to:

* Provide an accurate delivery address.
* Be available to receive the order.
* Answer delivery calls if necessary.
* Treat restaurant staff and delivery partners respectfully.

Failure to receive an order at the provided address may result in cancellation without refund where permitted by law.

---

# 10. Restaurant Responsibility

Restaurant partners are solely responsible for:

* Food preparation
* Ingredients
* Taste
* Hygiene
* Packaging
* Food safety
* Compliance with applicable food laws

Food4Campus acts as a technology platform connecting customers, restaurants, and delivery partners.

---

# 11. Delivery Partner Responsibility

Delivery partners are responsible for transporting orders from restaurants to customers.

Customers must not:

* Abuse or threaten delivery partners.
* Ask delivery partners to perform unlawful activities.
* Request deliveries outside the app without mutual agreement.

---

# 12. Promotions and Coupons

Coupons and promotional offers:

* Are subject to eligibility.
* Cannot be exchanged for cash.
* May expire without notice.
* May be cancelled in cases of misuse or fraud.

Food4Campus reserves the right to modify or withdraw promotions at any time.

---

# 13. Prohibited Activities

Users must not:

* Create fake accounts.
* Use stolen payment methods.
* Place fraudulent orders.
* Abuse promotional offers.
* Interfere with app functionality.
* Upload harmful software or malicious code.
* Violate applicable laws.

Violation of these Terms may result in suspension or permanent termination of the account.

---

# 14. Intellectual Property

The Food4Campus name, logo, trademarks, app design, content, software, graphics, and other intellectual property are owned by Food4Campus or its licensors.

You may not copy, reproduce, modify, distribute, or use Food4Campus intellectual property without prior written permission.

---

# 15. Limitation of Liability

To the maximum extent permitted by law, Food4Campus shall not be liable for:

* Food quality or taste disputes.
* Allergic reactions or dietary issues.
* Restaurant negligence.
* Indirect, incidental, or consequential damages.
* Delays caused by traffic, weather, or force majeure events.

Where liability cannot be excluded by law, Food4Campus's liability shall be limited to the value of the affected order.

---

# 16. Suspension and Termination

Food4Campus may suspend or terminate any account without prior notice if:

* These Terms are violated.
* Fraudulent activity is detected.
* Misuse of the platform occurs.
* Required by law.

---

# 17. Privacy

Your use of Food4Campus is also governed by our Privacy Policy, which explains how we collect, use, and protect your personal information.

---

# 18. Governing Law

These Terms & Conditions shall be governed by and interpreted in accordance with the laws of India.

Any disputes arising out of or relating to these Terms shall be subject to the exclusive jurisdiction of the courts where Food4Campus's registered office is located.

---

# 19. Changes to the Terms

Food4Campus may update these Terms & Conditions from time to time.

Updated versions will be published within the app or on the official website.

Continued use of Food4Campus after changes become effective constitutes acceptance of the revised Terms.

---

# 20. Contact Us

If you have any questions regarding these Terms & Conditions, please contact:

**Food4Campus**

Email: launchlysoftware@gmail.com

Website: https://www.dharfar.com

Customer Support: +91 9693318841

Registered Office:

Laheriasarai , Darbhanga , Bihar 846003

India
`;

export default function TermsPage() {
  return <LegalDocument title="Terms & Conditions" updatedAt="July 29, 2026" content={termsAndConditions} />;
}
