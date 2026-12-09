import { createElement, type ReactNode } from "react";
import { Card, Stack, Text } from "@sanity/ui";
import { defineConfig, type NavbarProps } from "sanity";
import { structureTool, type StructureBuilder } from "sanity/structure";
import { schemaTypes } from "./schemaTypes";
import { assertDataset, assertProjectId } from "../../scripts/lib/environments.mjs";

const dataset = assertDataset(process.env.SANITY_STUDIO_DATASET);
const projectId = assertProjectId(process.env.SANITY_STUDIO_PROJECT_ID);
const isProduction = dataset === "production";

// Non-production datasets get a persistent strip above the default navbar.
function DatasetNavbar(props: NavbarProps): ReactNode {
  return createElement(
    Stack,
    { space: 0 },
    props.renderDefault(props),
    createElement(
      Card,
      { tone: "caution", padding: 2, borderBottom: true },
      createElement(
        Text,
        { size: 1, weight: "bold", align: "center" },
        `${dataset.toUpperCase()} dataset: changes here never reach www.rebuild.us`,
      ),
    ),
  );
}

// Singletons open on their fixed document ID, never an unordered first match.
const singleton = (S: StructureBuilder, type: string, title: string) =>
  S.listItem()
    .title(title)
    .id(type)
    .child(S.document().schemaType(type).documentId(type));

export default defineConfig({
  name: "rebuild",
  title: isProduction ? "Rebuild" : `Rebuild (${dataset})`,
  projectId,
  dataset,
  ...(isProduction ? {} : { studio: { components: { navbar: DatasetNavbar } } }),
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title("Content")
          .items([
            singleton(S, "siteSettings", "Settings"),
            S.divider(),
            S.listItem()
              .title("Pages")
              .child(
                S.list()
                  .title("Pages")
                  .items([
                    singleton(S, "homePage", "Home"),
                    singleton(S, "resourcesPage", "Resources"),
                    singleton(S, "membershipHubPage", "Membership Hub"),
                    singleton(S, "getInvolvedPage", "Get Involved"),
                    singleton(S, "newsroomPage", "Newsroom"),
                    singleton(S, "rebuildUsPage", "Rebuild Us"),
                    singleton(S, "donatePage", "Donate"),
                    S.documentTypeListItem("utilityPage").title("Utility Pages"),
                  ]),
              ),
            S.divider(),
            S.documentTypeListItem("partner").title("Partners"),
            S.documentTypeListItem("newsArticle").title("News Articles"),
            S.divider(),
            S.listItem()
              .title("Resources")
              .child(
                S.list()
                  .title("Resources")
                  .items([
                    S.documentTypeListItem("resourceGuide").title(
                      "Resource Guides",
                    ),
                    S.documentTypeListItem("resourceVideo").title(
                      "Resource Videos",
                    ),
                  ]),
              ),
            S.documentTypeListItem("sharePage").title("Share Pages (PDF)"),
            S.divider(),
            S.listItem()
              .title("Legacy (retiring after cutover)")
              .child(
                S.list()
                  .title("Legacy (retiring after cutover)")
                  .items([
                    S.documentTypeListItem("privacyPage").title("Privacy"),
                    S.documentTypeListItem("aboutPage").title("About"),
                    S.documentTypeListItem("newsPage").title("News"),
                    S.documentTypeListItem("contactPage").title("Contact"),
                    S.documentTypeListItem("caseStudiesPage").title(
                      "Case Studies",
                    ),
                    S.documentTypeListItem("memberPortalPage").title(
                      "Member Portal",
                    ),
                  ]),
              ),
          ]),
    }),
  ],
  schema: {
    types: schemaTypes,
  },
});
