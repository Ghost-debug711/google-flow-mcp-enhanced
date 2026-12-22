# Flow project tools • local edition

Based on abhiramvishal/flow-mcp af59b90, unofficial MIT fork. The published npm package does not include these edits.

1. Extract the folder and run `npm ci --ignore-scripts` inside it with Node 22 or newer. Install Chrome if missing.
2. Run `node bin/flow-mcp.js login` and sign in yourself in the dedicated Chrome window. Open an existing Flow project and stay on its grid.
3. For Codex use this entry in your config.toml, replacing the example path with the absolute path to your extracted copy. Restart the client.

```toml
[mcp_servers.flow]
command = "node"
args = ["/absolute/path/to/flow-mcp/bin/flow-mcp.js"]
```

Ask the client to call `flow_list_tools` with {}. Check visible_tools and matches. Then use `flow_open_tool` with {"name":"image_extractor"}, {"name":"svg_editor"} or an exact listed title. Call `flow_tool_controls` with {} to inspect the editor, or `flow_screenshot` to see it. Finish edits and export in Flow. Return to the grid manually before changing tools.

Only visible project gallery cards on /project/ID/tools and same-project editors under /tools/ are supported. The two English shortcuts are candidate labels. Account access, names and markup may vary. Scroll for additional cards and list again. Embedded editor contents, automated extraction, SVG modification, generation and export are outside these three calls. Opening a tool is not evidence of a completed edit. The original tools retain their credit rules.

Browser test uses synthetic pages with no Google requests. Run FLOW_TEST_CHROME=/path/to/chromium npm test on Linux to include it.
