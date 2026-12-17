# Member C drop-in (feature/recommendation-engine)

Unzip this folder's CONTENTS over the repository root (paths are repo-relative), then:

    npm pkg set scripts.test:engine="node --test \"tests/**/*.test.js\""
    npm run test:engine            # 64 tests
    node server/index.js           # engine API at http://localhost:5000/api/engine/*

New: src/engine, src/data, tests, scripts/{importData,runSample}.js, server/routes/engine{Handlers,Routes}.js, docs/04..., docs/member-c-handoff.md, docs/sample-*.json
Modified (small, intentional):
  server/index.js                         +2 lines (mount /api/engine)
  src/services/engineServiceAdapter.js    replaced (was the placeholder adapter)
  docs/status.md                          Member C row -> Done

Read docs/member-c-handoff.md first (what A and B need to know).
