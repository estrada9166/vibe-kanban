# Agentic Manager — Task Tracker

## Improvement Roadmap

### Phase 1 — Security and Contract Integrity
- [x] Enforce private agent visibility rules
- [x] Restrict agent mutation/deletion to creator
- [x] Block cross-project task dependency references
- [x] Add delete endpoint for learnings
- [x] Align pagination contract to `meta`
- [x] Support task search in backend

### Phase 2 — Agent UX and Prompt Reliability
- [x] Add LLM product selector in prompt generator
- [x] Add per-product setup guidance (Codex/Cursor/Claude/ChatGPT/Generic)
- [x] Add startup verification prompt and command templates
- [x] Embed runtime target into generated system prompt

### Phase 3 — Documentation Quality
- [x] Replace placeholder client docs
- [x] Add root project documentation
- [x] Add server-focused documentation
- [x] Update API skills guide endpoints/examples

### Phase 4 — Quality and Operations (Next)
- [ ] Resolve remaining frontend lint violations
- [ ] Add automated integration tests for auth/tasks/agents flows
- [ ] Add CI workflow for lint/build/test gates
- [ ] Add deployment runbook with rollback procedure
