# apps/server

## Logging

Keep log messages fixed and put variables in the metadata object, not in a template string.
A fixed message is searchable across every occurrence, and the metadata shows what varied.

## Chowdeck errors reach the agent

Chowdeck is an MCP server, so the agent sees what any MCP client would: when a
Chowdeck call fails inside a tool, the tool answers with `chowdeckToolFailure`
(its code plus Chowdeck's own reason), never a generic failure. Tools of ours
that wrap Chowdeck calls get this from `guarded` in `agent-tools.factory.ts`; a
tool that returns its own result for a refusal carries Chowdeck's reason in it.
