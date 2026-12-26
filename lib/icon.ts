/** The id of a tool's drawing in public/skills.svg: "Node.js" is "node-js". */
export const iconId = (tool: string) => tool.toLowerCase().replace(/[^a-z0-9]+/g, "-");
