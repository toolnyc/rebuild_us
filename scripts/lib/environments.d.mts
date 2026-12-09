export type Dataset = "production" | "staging";
export interface StudioTarget {
  readonly dataset: Dataset;
  readonly host: string;
  readonly appId: string;
  readonly shareOrigin: string;
}
export const STUDIO_TARGETS: Readonly<Record<Dataset, Readonly<StudioTarget>>>;
export function assertDataset(value: unknown): Dataset;
export function assertProjectId(value: unknown): string;
export function getStudioTarget(dataset: unknown): Readonly<StudioTarget>;
export function assertStudioTarget(dataset: unknown, actual: {host?: string; appId?: string} | undefined): Readonly<StudioTarget>;
