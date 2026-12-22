export function formatBuildId(): string {
  const milestone = __ULUGBEY_MILESTONE__;
  const commit = __ULUGBEY_COMMIT__;
  const shortCommit = commit.length > 7 ? commit.slice(0, 7) : commit;
  return `${milestone} · ${shortCommit}`;
}
