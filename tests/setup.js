import fc from 'fast-check';

// Every property test runs at least 100 cases (design.md, Testing Strategy).
fc.configureGlobal({ numRuns: 100 });
