import directory from "../../../backend/app/data/catalog.json";

export type Tool = (typeof directory)[number];
export const tools = directory;
export const toolsBySlug = new Map(tools.map((tool) => [tool.slug, tool]));

