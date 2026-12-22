# Food4Campus × Swiggy Food for Thought 2.0 — 5-Slide Pitch Deck

**Positioning**: Food4Campus — *The Campus Food Experience Platform*  
**Tagline**: *"One Campus. Every Craving. Smarter Food Experiences."*

---

## Slide 1: Campus Insight — The Unmet Student Need
- **The Problem**: India's residential college students order food frequently in ₹70–₹140 ticket sizes, where flat delivery fees + packaging charges make solo ordering unaffordable.
- **Last-Mile Campus Friction**: Hostel gates, academic blocks, and security desks cause rider wait times, missed calls, and failed drops.
- **Fragmented Group Ordering**: Students coordinate hostel/study-group meals over WhatsApp and split UPI manually, losing batching efficiency.
- **Primary Validation**: Live student survey deployed at `/campus/research` (collecting genuine campus responses; no fabricated statistics).

---

## Slide 2: Proposed Solution — Food4Campus × Swiggy
- **Complementary Campus Layer**: Food4Campus is designed as a campus-specific experience layer on top of Swiggy's ecosystem (not a replacement).
- **Campus-First Discovery**: Under-₹99 / ₹149 student value collections, late-night snack discovery, and a simulated AI Campus Meal Finder.
- **Campus Group Ordering**: One shareable invite code/link for hostel friends to add meals into a single batched cart with automatic per-member delivery fee splitting.
- **Smart Campus Fulfilment**: Pre-mapped campus pickup hubs (Hostel Gates, Central Library, Academic Plazas) for faster rider handoffs.
- **Swiggy Food MCP Ready**: Integration-ready adapter mapping `mcp.swiggy.com/food` tools (`search_restaurants`, `search_menu`, `get_food_cart`, `fetch_food_coupons`, `apply_food_coupon`).

---

## Slide 3: User Journey & Functional Prototype
1. **Student Entry (`/campus`)**: Opens Food4Campus web prototype.
2. **Campus Context**: Selects Campus Hub (e.g., *MANIT Bhopal*) & Pickup Point (*Hostel 4 Main Gate*).
3. **Discover Food**: Browses Under-₹99 / ₹149 meals or uses the AI Meal Finder.
4. **Select Food**: Adds meals to cart from campus outlets.
5. **Group Ordering (`/campus/group-order`)**: Shares invite code, friends join & add items, delivery fee splits automatically.
6. **Checkout**: Applies campus offer (`CAMPUS20` / `GROUP30` demo) and places prototype order.
7. **Fulfilment**: Tracks order stages (`Confirmed` → `Preparing` → `At Campus Gate` → `Delivered`).
8. **Feedback**: Submits star rating & delivery feedback.

---

## Slide 4: Business Impact for Swiggy
- **Student Acquisition & 4-Year LTV**: Capturing students in college builds a daily ordering habit before they enter the urban workforce.
- **Higher AOV via Group Batching**: Combining 3–4 student meals into one group order increases basket size while reducing per-student delivery cost.
- **Rider Efficiency**: Fixed campus pickup hubs eliminate inside-campus navigation delays and reduce gate wait time.
- **Metric Discipline**:
  - *Actual Observed*: Working 4-app codebase + live survey collector (`/campus/research`).
  - *Pilot Assumptions*: 1 residential campus (~3,500–5,000 students), 8–12 outlets, 4 pickup hubs.
  - *Future Targets*: Higher repeat weekly orders/student, group-order adoption %, and faster rider turnaround.

---

## Slide 5: Execution Plan — Single-Campus Pilot
- **Phase 1 (Weeks 1–2 — Pilot Launch)**: Deploy at 1 residential campus with 4 mapped pickup hubs and 8–12 student-favorite outlets.
- **Phase 2 (Weeks 3–4 — Swiggy MCP Connection)**: Connect live `mcp.swiggy.com/food` via OAuth 2.1 PKCE for real-time Swiggy restaurant discovery, menu sync, cart, and coupons.
- **Phase 3 (Month 2+ — Scale)**: Replicate campus hub templates across IITs, NITs, and major private universities.
- **Key Risks & Mitigations**:
  - *Hostel gate curfews*: Partner with campus security desks for designated drop zones.
  - *Low solo margins*: Incentivize batched group orders with shared delivery fees.
