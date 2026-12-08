export const pages = {
  home: { path: "/", kind: "home" },
  resources: { path: "/resources", kind: "resources", label: ["navResources", "Resources"] },
  hub: { path: "/membership-hub", kind: "membership-hub", label: ["navMembershipHub", "Membership Hub"] },
  involved: { path: "/get-involved", kind: "get-involved", label: ["navGetInvolved", "Get Involved"] },
  newsroom: { path: "/newsroom", kind: "newsroom", label: ["navNewsroom", "Newsroom"] },
  archive: { path: "/newsroom/archive", kind: "archive" },
  rebuildUs: { path: "/rebuild-us", kind: "rebuild-us", label: ["navRebuildUs", "Rebuild Us"] },
  donate: { path: "/donate", kind: "donate", label: ["navDonate", "Donate"] },
} as const;

export const utilityPaths = ["/privacy", "/rebuild-us/privacy", "/terms", "/donor-policy", "/accessibility"] as const;

export const header = [
  { label: ["navGetHelp", "Get Help"], items: ["resources", "hub"] },
  "involved", "newsroom", "rebuildUs",
] as const;

export const footer = {
  columns: [
    { label: ["footerAssociation", "Rebuild: The National Disaster Survivors Association"], items: [
      pages.resources, pages.hub, pages.newsroom,
    ] },
    { label: ["footerRebuildUs", "Rebuild Us"], items: [
      { path: pages.rebuildUs.path, label: ["footerRebuildUsHome", "Rebuild Us Home"] },
      { path: utilityPaths[1] }, { path: utilityPaths[3] },
    ] },
    { label: ["footerGetInvolved", "Get Involved"], items: [
      { path: `${pages.involved.path}#membership`, label: ["navMembership", "Membership"] },
      { path: `${pages.involved.path}#volunteer`, label: ["navVolunteer", "Volunteer"] },
      pages.donate,
    ] },
  ],
  legal: [utilityPaths[0], utilityPaths[2], utilityPaths[3], utilityPaths[4]],
} as const;
