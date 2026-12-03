// The official mattpocock-skills plugin still enabled beside forge-sdlc, whose
// bundled skills are its copies: each settings scope that enables a
// `mattpocock-skills@<marketplace>` is one band problem naming the command that
// removes it there. Pure: run-pane.tsx reads `enabledPlugins` from each scope.

// The scopes `claude plugin uninstall --scope` takes, lowest precedence first.
export const UNINSTALL_SCOPES = ['user', 'project', 'local'] as const;
export type UninstallScope = (typeof UNINSTALL_SCOPES)[number];

// A marketplace name of plain characters only: the key is copied into a shown shell command.
const OFFICIAL = /^mattpocock-skills@[A-Za-z0-9._-]+$/;

// One problem per plugin key set true in a scope's `enabledPlugins`; a value
// that is not an object of booleans says nothing.
export function officialPluginProblems(enabledByScope: Partial<Record<UninstallScope, unknown>>): string[] {
  const problems: string[] = [];
  for (const scope of UNINSTALL_SCOPES) {
    const enabled = enabledByScope[scope];
    if (!enabled || typeof enabled !== 'object' || Array.isArray(enabled)) continue;
    for (const [plugin, on] of Object.entries(enabled))
      if (on === true && OFFICIAL.test(plugin))
        problems.push(
          `${plugin} is still enabled beside forge-sdlc's bundled skills: claude plugin uninstall ${plugin} --scope ${scope}`,
        );
  }
  return problems;
}
