# Food4Campus × Swiggy Food for Thought 2.0 — Video Walkthrough Script

**Target Duration**: ~2.5 – 3 minutes  
**Environment**: Local Web Prototype (`http://localhost:3000/campus`) + Admin/Restaurant Panel (`http://localhost:3000/login`)

---

## 0:00 – 0:25 | The Campus Problem
- **Visual**: Open `http://localhost:3000/campus` (Hero + Campus Hub Selector).
- **Voiceover**:
  > "Across India's college campuses, students eat in ₹80 to ₹140 budgets—yet solo delivery fees, hostel-gate confusion, and manual WhatsApp group splits make ordering frustrating. Meet **Food4Campus** — *The Campus Food Experience Platform* — built as a complementary campus layer for Swiggy."

## 0:25 – 1:05 | Campus Context, Affordability & AI Meal Finder
- **Visual**:
  1. Switch Campus Hub (`MANIT Bhopal`) and Pickup Point (`Hostel 4 Main Gate`).
  2. Click **Under ₹99** filter chip and add *Student Rajma Chawal Bowl* (₹89).
  3. Adjust **AI Campus Meal Finder** slider (`₹140`, *Hostel Group Study*) and add a recommended item.
- **Voiceover**:
  > "A student starts by picking their campus and exact hostel or library pickup point. They can filter meals under ₹99 or use our lightweight AI Meal Finder prototype to match their budget and occasion."

## 1:05 – 1:50 | Campus Group Ordering (Core Differentiator)
- **Visual**:
  1. Navigate to `/campus/group-order`.
  2. Click **Copy Link** on the shareable invite (`F4C-HOSTEL4-82`).
  3. Add a friend (*Priya*), switch between members, and add items to the Combined Group Cart.
  4. Highlight the automatic **Shared Delivery Fee split** and `GROUP30` batch savings, then click **Checkout Combined Group Order (Demo)**.
- **Voiceover**:
  > "Instead of ordering separately and paying delivery three times, one student starts a Campus Group Order and shares a link. Friends add their own meals to a single batched cart, delivery fees split automatically, and the rider drops everything at one campus hub."

## 1:50 – 2:20 | Smart Campus Fulfilment & Primary Research
- **Visual**:
  1. On `/campus`, advance the **Smart Campus Fulfilment** tracker (`Confirmed` → `Preparing` → `At Campus Gate` → `Delivered`) and submit a 5-star rating.
  2. Open `/campus/research` showing the live student survey & CSV export.
- **Voiceover**:
  > "Students track fulfilment right to their hostel gate and rate the drop. We also built a live primary research portal to capture real student pain points and export verified CSV analytics."

## 2:20 – 2:55 | Swiggy Food MCP & Business Value
- **Visual**: Open `/campus/swiggy-impact` and `/campus/pitch`.
- **Voiceover**:
  > "Under the hood, Food4Campus includes an integration-ready adapter for Swiggy's Food MCP Server (`mcp.swiggy.com/food`) mapping `search_restaurants`, `search_menu`, `get_food_cart`, and `apply_food_coupon` once OAuth 2.1 PKCE access is connected. For Swiggy, a single-campus pilot drives higher group AOV, faster gate turnarounds, and 4-year student habit retention."
