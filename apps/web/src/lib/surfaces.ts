export const surfaces = ["base", "brand", "soft", "strong", "alert", "inverse"] as const;
export type SurfaceName = (typeof surfaces)[number];

// Card surface names from Sanity (surfaceCard.surface) mapped to surface names.
export const cardSurface = { white: "base", yellow: "brand", sage: "soft", orange: "strong" } as const;
