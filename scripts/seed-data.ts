// Shared sample roster: ~24 real companies across regions/segments/industries
// so the app is testable immediately without the team's real sheet.

export interface SeedCustomer {
  name: string;
  domain: string;
  industry: string;
  segment: string;
  region: string;
  country: string;
  is_active?: boolean;
}

export const SEED_CUSTOMERS: SeedCustomer[] = [
  // North America
  { name: "Stripe", domain: "stripe.com", industry: "Fintech", segment: "Enterprise", region: "NA", country: "United States" },
  { name: "Ramp", domain: "ramp.com", industry: "Fintech", segment: "Enterprise", region: "NA", country: "United States" },
  { name: "Plaid", domain: "plaid.com", industry: "Fintech", segment: "SMB", region: "NA", country: "United States" },
  { name: "Coinbase", domain: "coinbase.com", industry: "Fintech", segment: "Enterprise", region: "NA", country: "United States" },
  { name: "Robinhood", domain: "robinhood.com", industry: "Fintech", segment: "SMB", region: "NA", country: "United States" },
  { name: "Notion", domain: "notion.so", industry: "Software", segment: "SMB", region: "NA", country: "United States" },
  { name: "Figma", domain: "figma.com", industry: "Software", segment: "Enterprise", region: "NA", country: "United States" },
  { name: "Datadog", domain: "datadoghq.com", industry: "Software", segment: "Enterprise", region: "NA", country: "United States" },
  { name: "Airbnb", domain: "airbnb.com", industry: "Travel", segment: "Enterprise", region: "NA", country: "United States" },
  { name: "Shopify", domain: "shopify.com", industry: "E-commerce", segment: "Enterprise", region: "NA", country: "Canada" },

  // EMEA
  { name: "Revolut", domain: "revolut.com", industry: "Fintech", segment: "Enterprise", region: "EMEA", country: "United Kingdom" },
  { name: "Monzo", domain: "monzo.com", industry: "Fintech", segment: "SMB", region: "EMEA", country: "United Kingdom" },
  { name: "Klarna", domain: "klarna.com", industry: "Fintech", segment: "Enterprise", region: "EMEA", country: "Sweden" },
  { name: "Adyen", domain: "adyen.com", industry: "Fintech", segment: "Enterprise", region: "EMEA", country: "Netherlands" },
  { name: "N26", domain: "n26.com", industry: "Fintech", segment: "SMB", region: "EMEA", country: "Germany" },
  { name: "Spotify", domain: "spotify.com", industry: "Media", segment: "Enterprise", region: "EMEA", country: "Sweden" },
  { name: "Louis Vuitton", domain: "louisvuitton.com", industry: "Retail", segment: "Luxury", region: "EMEA", country: "France" },
  { name: "Gucci", domain: "gucci.com", industry: "Retail", segment: "Luxury", region: "EMEA", country: "Italy" },

  // APAC
  { name: "Canva", domain: "canva.com", industry: "Software", segment: "Enterprise", region: "APAC", country: "Australia" },
  { name: "Atlassian", domain: "atlassian.com", industry: "Software", segment: "Enterprise", region: "APAC", country: "Australia" },
  { name: "Afterpay", domain: "afterpay.com", industry: "Fintech", segment: "SMB", region: "APAC", country: "Australia" },
  { name: "Grab", domain: "grab.com", industry: "Transportation", segment: "Enterprise", region: "APAC", country: "Singapore" },
  { name: "Sea", domain: "sea.com", industry: "E-commerce", segment: "Enterprise", region: "APAC", country: "Singapore" },
  { name: "Rakuten", domain: "rakuten.com", industry: "E-commerce", segment: "Enterprise", region: "APAC", country: "Japan" },
];
