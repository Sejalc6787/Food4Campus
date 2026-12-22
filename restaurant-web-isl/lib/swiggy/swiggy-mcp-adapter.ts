export interface SwiggyMcpToolSpec {
  toolName: string;
  server: "mcp.swiggy.com/food";
  purpose: string;
  food4CampusMapping: string;
  status: "planned_oauth_required" | "simulated_adapter";
  samplePayload: Record<string, unknown>;
}

export interface SwiggyMcpIntegrationStatus {
  connected: boolean;
  serverUrl: string;
  authProtocol: string;
  missingRequirements: string[];
  tools: SwiggyMcpToolSpec[];
}

/**
 * Integration-ready Swiggy Food MCP adapter specification.
 * Clearly separates planned mcp.swiggy.com/food capabilities from local Food4Campus simulation.
 */
export function getSwiggyMcpStatus(): SwiggyMcpIntegrationStatus {
  return {
    connected: false,
    serverUrl: "https://mcp.swiggy.com/food",
    authProtocol: "Streamable HTTP (JSON-RPC) + OAuth 2.1 with PKCE",
    missingRequirements: [
      "Active Swiggy MCP client session & OAuth 2.1 PKCE user authorization token",
      "Swiggy Builders Club / competition MCP server access credentials in runtime environment",
      "Live Swiggy Food MCP endpoint connectivity (currently no Swiggy MCP server is attached in this workspace)",
    ],
    tools: [
      {
        toolName: "get_addresses",
        server: "mcp.swiggy.com/food",
        purpose: "Retrieve saved user delivery addresses (paginated) or resolve campus coordinates.",
        food4CampusMapping: "Maps student's campus hub & hostel/block pickup point to Swiggy delivery coordinates.",
        status: "planned_oauth_required",
        samplePayload: {
          page: 1,
          campusContext: "MANIT Bhopal Campus — Hostel 4 Main Gate",
        },
      },
      {
        toolName: "search_restaurants",
        server: "mcp.swiggy.com/food",
        purpose: "Discover restaurants by cuisine, intent, or campus location.",
        food4CampusMapping: "Powers Campus Food Discovery with student affordability & prep-time ranking.",
        status: "simulated_adapter",
        samplePayload: {
          query: "budget student bowls under 149",
          lat: 23.2156,
          lng: 77.4085,
        },
      },
      {
        toolName: "search_menu",
        server: "mcp.swiggy.com/food",
        purpose: "Cross-restaurant dish search or restaurant-scoped dish lookup.",
        food4CampusMapping: "Powers 'Under ₹99' & AI Meal Finder budget discovery across campus outlets.",
        status: "simulated_adapter",
        samplePayload: {
          query: "masala dosa or rajma bowl",
          maxPrice: 99,
        },
      },
      {
        toolName: "get_restaurant_menu",
        server: "mcp.swiggy.com/food",
        purpose: "Fetch categorized menu items, prices, and variantsV2/variations.",
        food4CampusMapping: "Populates outlet menu cards & group-order item pickers.",
        status: "planned_oauth_required",
        samplePayload: {
          restaurantId: "swiggy_rest_id_placeholder",
        },
      },
      {
        toolName: "get_food_cart",
        server: "mcp.swiggy.com/food",
        purpose: "Inspect active cart items, pricing breakdown, and valid_addons.",
        food4CampusMapping: "Syncs combined Campus Group Order cart into Swiggy checkout.",
        status: "planned_oauth_required",
        samplePayload: {
          mode: "group_cart_aggregation",
        },
      },
      {
        toolName: "fetch_food_coupons",
        server: "mcp.swiggy.com/food",
        purpose: "Fetch eligible discount codes and offers for the active cart.",
        food4CampusMapping: "Surfaces student & group-order savings during checkout.",
        status: "planned_oauth_required",
        samplePayload: {
          cartSubtotal: 349,
        },
      },
      {
        toolName: "apply_food_coupon",
        server: "mcp.swiggy.com/food",
        purpose: "Apply an eligible coupon code to the cart before checkout.",
        food4CampusMapping: "Applies group-order batching or campus promo discount.",
        status: "planned_oauth_required",
        samplePayload: {
          couponCode: "CAMPUS20",
        },
      },
    ],
  };
}
