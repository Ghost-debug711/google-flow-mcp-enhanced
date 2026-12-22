# Google Flow MCP Enhanced

This unofficial edition extends [flow-mcp at af59b90](https://github.com/abhiramvishal/flow-mcp/tree/af59b90) with three tools for the Google Flow project gallery.

- `flow_list_tools` lists visible project tools.
- `flow_open_tool` opens a matching tool by name or by the English shortcuts `image_extractor` and `svg_editor`.
- `flow_tool_controls` reports visible controls in the open editor.

Follow [local setup](FLOW-TOOLS.md) to run this copy in Codex. The upstream npm package lacks these changes. See [original documentation](UPSTREAM.md) for the generation, music and film workflows. Google sign-in and access to the relevant tools are required. Paid generations consume your own credits.

Gallery tests use simulated pages. Live availability and editor names vary. Complete extraction, editing and export inside Flow.

Run `npm ci --ignore-scripts`, then `npm test`. Set FLOW_TEST_CHROME to the Chromium executable path to include the offline browser test.

[MIT license](LICENSE)
