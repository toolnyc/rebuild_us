import { defineConfig } from "sanity";
import { structureTool, type StructureBuilder } from "sanity/structure";
import { schemaTypes } from "./schemaTypes";

// Singletons open on their fixed document ID, never an unordered first match.
const singleton = (S: StructureBuilder, type: string, title: string) =>
  S.listItem()
    .title(title)
    .id(type)
    .child(S.document().schemaType(type).documentId(type));

export default defineConfig({
  name: "rebuild",
  title: "Rebuild",
  projectId: process.env.SANITY_STUDIO_PROJECT_ID!,
  dataset: process.env.SANITY_STUDIO_DATASET ?? "production",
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
                    singleton(S, "networkPage", "Network"),
                    singleton(S, "resourcesPage", "Resources"),
                    singleton(S, "membershipHubPage", "Membership Hub"),
                    singleton(S, "getInvolvedPage", "Get Involved"),
                    singleton(S, "newsroomPage", "Newsroom"),
                    S.documentTypeListItem("utilityPage").title("Utility Pages"),
                  ]),
              ),
            S.divider(),
            S.listItem()
              .title("Network")
              .child(
                S.list()
                  .title("Network")
                  .items([
                    S.documentTypeListItem("partner").title("Partners"),
                    S.documentTypeListItem("campaign").title("Campaigns"),
                  ]),
              ),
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
                    S.documentTypeListItem("splashPage").title("Splash Page"),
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
