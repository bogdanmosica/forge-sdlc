// The roster's problems in the band above the prompt, through `claude plugin
// test`: docs/agents/forge.yaml and forge.md's deprecated sections read at each
// refresh, each problem toasted the first time it is seen and kept in the band
// while it lasts. The stand-in host is run-pane.fixture.tsx's.
import { test, expect, mock } from 'claude-code/testing';
import type { AgentSpawnInput } from 'claude-code';
import { HOST_CONFIG, band, forgeConfig, seat, start } from './run-pane.fixture';

const ROSTER = 'docs/agents/forge.yaml';

test('a bad roster entry is toasted once and kept in the band while it stays bad', async ($, on) => {
  const clock = mock.clock(on);
  const s = seat(on, {
    files: {
      [HOST_CONFIG]: forgeConfig(),
      [ROSTER]: 'version: 1\nroles:\n  reviewer:\n    effort: extreme\n',
    },
  });
  await start($, clock);
  await clock.advance(5000);
  await clock.advance(5000);
  const said = s.toasts.filter((t) => t.includes('roles.reviewer.effort'));
  expect(said).toEqual([
    'forge-sdlc: roster: roles.reviewer.effort "extreme" is not low|medium|high|xhigh|max; ignored',
  ]);
  expect(await band($)).toContain('roster: roles.reviewer.effort "extreme" is not low|medium|high|xhigh|max; ignored');

  // fixed: the note leaves the band and nothing more is said
  s.files[ROSTER] = 'version: 1\nroles:\n  reviewer:\n    effort: high\n';
  await clock.advance(5000);
  expect(await band($)).not.toContain('roster');
  expect(s.toasts.filter((t) => t.includes('roster'))).toHaveLength(1);
});

test('## Routing bullets and ## Policy skills are toasted as deprecated, each naming forge.yaml and the key to move', async ($, on) => {
  const clock = mock.clock(on);
  const s = seat(on, {
    files: {
      [HOST_CONFIG]: forgeConfig(
        '\n## Routing\n- model.researcher: haiku\n- effort.Explore: low\n\n## Policy skills\n- skills: writing-for-agents\n',
      ),
    },
  });
  await start($, clock);
  const said = s.toasts.join('\n');
  expect(said).toContain(
    '## Routing: model.researcher is deprecated; move it to roles.researcher.model in docs/agents/forge.yaml',
  );
  expect(said).toContain(
    '## Routing: effort.Explore is deprecated and has no docs/agents/forge.yaml equivalent; it stops working when ## Routing is removed',
  );
  expect(said).toContain('## Policy skills: skills is deprecated; move it to slots.policy in docs/agents/forge.yaml');
  const shown = await band($);
  expect(shown).toContain('move it to roles.researcher.model in docs/agents/forge.yaml');
  expect(shown).toContain('move it to slots.policy in docs/agents/forge.yaml');
  // said once, however many refreshes follow
  const count = s.toasts.length;
  await clock.advance(5000);
  expect(s.toasts).toHaveLength(count);
});

test("a shipped mattpocock-skills:<name> the roster names is read as forge-sdlc:<name>, its deprecation toasted once and kept in the band", async ($, on) => {
  const clock = mock.clock(on);
  const s = seat(on, {
    files: {
      [HOST_CONFIG]: forgeConfig(),
      [ROSTER]: 'version: 1\nslots:\n  implementer.tdd: mattpocock-skills:tdd\n  grilling: mattpocock-skills:grill-me\n',
      'UPSTREAM.lock': 'repo: github.com/mattpocock/skills\npr: wrapped v1.3.1@abc skills/engineering/pr\ntdd: shipped v1.3.1@abc skills/engineering/tdd\n',
    },
  });
  await start($, clock);
  await clock.advance(5000);
  const line = 'roster: slots.implementer.tdd "mattpocock-skills:tdd" is deprecated; read as forge-sdlc:tdd until 0.11.0, write forge-sdlc:tdd instead';
  expect(s.toasts.filter((t) => t.includes('mattpocock-skills'))).toEqual([`forge-sdlc: ${line}`]);
  expect(await band($)).toContain(line);
  expect(await band($)).not.toContain('grill-me');
});

test('an empty ## Routing and ## Policy skills of none say nothing', async ($, on) => {
  const clock = mock.clock(on);
  const s = seat(on, {
    files: { [HOST_CONFIG]: forgeConfig('\n## Routing\n\n## Policy skills\n- skills: none\n') },
  });
  await start($, clock);
  await clock.advance(5000);
  expect(s.toasts.filter((t) => t.includes('deprecated'))).toEqual([]);
  expect(await band($)).not.toContain('deprecated');
});

test('an invalid ## Routing value shows once in the band, as the routing note, beside its deprecation', async ($, on) => {
  const clock = mock.clock(on);
  const s = seat(on, { files: { [HOST_CONFIG]: forgeConfig('\n## Routing\n- model.researcher: sonet-5\n') } });
  await start($, clock);
  const shown = await band($);
  expect(shown.match(/sonet-5/g)).toHaveLength(1);
  expect(shown).toContain('routing ignored: model.researcher "sonet-5" is no model alias or claude-* id');
  expect(shown).toContain('## Routing: model.researcher is deprecated; move it to roles.researcher.model');
  expect(s.toasts.join('\n').match(/sonet-5/g)).toHaveLength(1);
});

test('a swap target not offered joins the roster note at the first spawn and leaves it once fixed', async ($, on) => {
  const clock = mock.clock(on);
  const s = seat(on, {
    files: {
      [HOST_CONFIG]: forgeConfig(),
      [ROSTER]: 'version: 1\nroles:\n  reviewer:\n    agent: ghost-plugin:reviewer\n',
    },
  });
  on('agent.offer', () => ({ isOffered: true }));
  on('agent.spawn', ($, e) => ({ model: e.parentModel, agentId: 'agent-9' }));
  await start($, clock);
  // before any spawn no listing has offered anything: nothing is reported yet
  expect(await band($)).not.toContain('names no offered agent');
  await $.agent.offer({ agent: 'forge-sdlc:reviewer', description: 'the reviewer', source: 'plugin', provider: { plugin: 'x', tier: 'user' } });
  await $.agent.spawn({
    tool_use_id: 'toolu_1',
    prompt: 'Review slice 03.',
    description: 'review slice 03',
    subagentType: 'forge-sdlc:reviewer',
    provider: { plugin: 'forge-sdlc', tier: 'user' },
    parentModel: 'claude-opus-5-5',
    background: false,
    fork: false,
  } as AgentSpawnInput);
  const line = 'roster: roles.reviewer.agent "ghost-plugin:reviewer" names no offered agent; forge-sdlc:reviewer spawns';
  await clock.advance(5000);
  expect(await band($)).toContain(line);
  expect(s.toasts.filter((t) => t.includes('names no offered agent'))).toEqual([`forge-sdlc: ${line}`]);

  s.files[ROSTER] = 'version: 1\n';
  await clock.advance(5000);
  expect(await band($)).not.toContain('roster');
});

test('a forge.yaml too broken to read enforce warns in the band that the roster is not enforced', async ($, on) => {
  const clock = mock.clock(on);
  const s = seat(on, {
    files: { [HOST_CONFIG]: forgeConfig(), [ROSTER]: 'version: 1\nenforce: [true\n' },
  });
  await start($, clock);
  const warning = 'roster: enforce is unreadable; the roster is not enforced until the file is fixed';
  expect(await band($)).toContain(warning);
  expect(s.toasts.filter((t) => t.includes('enforce is unreadable'))).toHaveLength(1);
  expect(s.toasts.join('\n')).toContain(warning);
});

test('a bad workflow: key is toasted once and kept in the band, as a roster problem is', async ($, on) => {
  const clock = mock.clock(on);
  const s = seat(on, {
    files: {
      [HOST_CONFIG]: forgeConfig(),
      [ROSTER]: 'version: 1\nworkflow:\n  gates:\n    pr: policy\n',
    },
  });
  await start($, clock);
  await clock.advance(5000);
  await clock.advance(5000);
  const said = s.toasts.filter((t) => t.includes('workflow.gates.pr'));
  expect(said).toHaveLength(1);
  expect(said[0]).toMatch(/^forge-sdlc: .*workflow\.gates\.pr is not a setting: Gate 4 is always the code owner’s; ignored/);
  expect(await band($)).toContain('workflow.gates.pr is not a setting');

  // fixed: the note leaves the band
  s.files[ROSTER] = 'version: 1\nworkflow:\n  gates:\n    plan: attended\n';
  await clock.advance(5000);
  expect(await band($)).not.toContain('workflow.gates');
});
