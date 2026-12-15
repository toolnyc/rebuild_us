import { createElement, type ReactNode } from "react";
import { Card, Stack, Text } from "@sanity/ui";
import { defineConfig, type NavbarProps } from "sanity";
import { structureTool } from "sanity/structure";
import { schemaTypes } from "./schemaTypes";
import { assertDataset, assertProjectId } from "../../scripts/lib/environments.mjs";

const dataset = assertDataset(process.env.SANITY_STUDIO_DATASET);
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

export default defineConfig({
  name: "rebuild",
  title: dataset === "production" ? "Rebuild" : `Rebuild (${dataset})`,
  projectId: assertProjectId(process.env.SANITY_STUDIO_PROJECT_ID),
  dataset,
  ...(dataset === "production" ? {} : { studio: { components: { navbar: DatasetNavbar } } }),
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title("Content")
          .items([
            S.listItem()
              .title("Settings")
              .child(
                S.document()
                  .schemaType("siteSettings")
                  .documentId("siteSettings"),
              ),
            S.divider(),
            S.listItem()
              .title("Pages")
              .child(
                S.list()
                  .title("Pages")
                  .items([
                    S.documentTypeListItem("splashPage").title("Splash Page"),
                    S.documentTypeListItem("privacyPage").title("Privacy"),
                    S.documentTypeListItem("aboutPage").title("About"),
                    S.documentTypeListItem("newsPage").title("News"),
                    S.documentTypeListItem("resourcesPage").title("Resources"),
                    S.documentTypeListItem("contactPage").title("Contact"),
                    S.documentTypeListItem("caseStudiesPage").title(
                      "Case Studies",
                    ),
                    S.documentTypeListItem("memberPortalPage").title(
                      "Member Portal",
                    ),
                  ]),
              ),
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
            S.divider(),
            S.documentTypeListItem("sharePage").title("Share Pages (PDF)"),
          ]),
    }),
  ],
  schema: {
    types: schemaTypes,
  },
});
