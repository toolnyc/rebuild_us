import { defineCliConfig } from 'sanity/cli';
import { assertProjectId, getStudioTarget } from '../../scripts/lib/environments.mjs';
import { config } from 'dotenv';

// Sanity loads CLI configuration before its own dotenv pass.
config({ path: ['.env.local', '.env'], quiet: true });
function selectedTarget() {
  try {
    return {
      projectId: assertProjectId(process.env.SANITY_STUDIO_PROJECT_ID),
      target: getStudioTarget(process.env.SANITY_STUDIO_DATASET),
    };
  } catch (error) {
    // The installed CLI catches config errors and may continue with defaults.
    // Exit here instead, so an invalid deployment cannot fall back to another app.
    console.error(error instanceof Error ? error.message : 'Invalid Studio target.');
    process.exit(1);
  }
}
const { projectId, target } = selectedTarget();

export default defineCliConfig({
  api: {
    projectId,
    dataset: target.dataset,
  },
  studioHost: target.host,
  deployment: {
    appId: target.appId,
  },
});
