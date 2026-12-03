// The mod hides no command (ADR 0029): the engine's own `command.describe`
// call, as the typeahead and /help make it, answers every command as it
// declares itself. Matt's skills ship inside forge-sdlc, so nothing is left to
// hide, and a host that keeps mattpocock-skills installed keeps its commands
// listed: what the owner installed is theirs to remove (the band names the
// uninstall command). The test stands for the engine beneath the mod.
import { test, expect } from 'claude-code/testing';
import type { Engine } from 'claude-code/testing';
import type { On, Origin } from 'claude-code';

const MATT: Origin = { plugin: 'mattpocock-skills@claude-plugins-official', tier: 'user' };
const FORGE: Origin = { plugin: 'forge-sdlc@forge-personal', tier: 'user' };

function seat(on: On) {
  on('command.describe', ($, e) => ({
    description: e.description,
    ...(e.argumentHint === undefined ? {} : { argumentHint: e.argumentHint }),
    isHidden: e.isHidden,
  }));
}

const describe = ($: Engine, command: string, provider: Origin) =>
  $.command.describe({
    command,
    description: `what ${command} does`,
    argumentHint: '[topic]',
    isHidden: false,
    immediate: false,
    provider,
  });

// The seven commands 0.9.x hid, the official plugin's and bare, and forge's own.
const ONCE_HIDDEN = ['wayfinder', 'to-spec', 'to-tickets', 'implement-spec', 'setup-matt-pocock-skills', 'code-review', 'pr'];
const LISTED: [string, Origin][] = [
  ...ONCE_HIDDEN.map((name): [string, Origin] => [`mattpocock-skills:${name}`, MATT]),
  ...ONCE_HIDDEN.map((name): [string, Origin] => [name, MATT]),
  ['forge-sdlc:wayfinder', FORGE],
  ['forge-sdlc:tdd', FORGE],
];

for (const [command, provider] of LISTED) {
  test(`${command} from ${provider.plugin} stays listed, as it declares itself`, async ($, on) => {
    seat(on);
    expect(await describe($, command, provider)).toEqual({
      description: `what ${command} does`,
      argumentHint: '[topic]',
      isHidden: false,
    });
  });
}
