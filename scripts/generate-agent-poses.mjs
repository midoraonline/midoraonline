// Regenerates components/agent/agentPoseData.ts from the design source of truth,
// ../midora_agent_pack_studio.html. Colours become CSS variables (--agent-*) so a
// shop can re-theme every agent below it. Run: node scripts/generate-agent-poses.mjs
import fs from "node:fs";
import vm from "node:vm";

const studioUrl = new URL("../../midora_agent_pack_studio.html", import.meta.url);
const outUrl = new URL("../components/agent/agentPoseData.ts", import.meta.url);

const html = fs.readFileSync(studioUrl, "utf8");
const start = html.indexOf("const DEFAULT_STATE");
const end = html.indexOf("// 1:1 Circular Avatar");
const avatarEnd = html.indexOf("function generateReactSnippet");
if (start < 0 || end < 0 || avatarEnd < 0) throw new Error("Studio markers not found");

const ctx = vm.createContext({});
vm.runInContext(html.slice(start, avatarEnd), ctx);

vm.runInContext(
  `
  const __v = (n) => 'var(--agent-' + n + ')';
  resolveTokens = function (o) {
    return {
      primary: __v('primary', o.primary), primaryDark: __v('primary-dark', shadeHex(o.primary, -18)),
      secondary: __v('secondary', o.secondary),
      bottoms: __v('bottoms', o.bottoms), bottomsDark: __v('bottoms-dark', shadeHex(o.bottoms, -16)),
      accent: __v('accent', o.accent),
      skin: __v('skin', o.skin), skinDark: __v('skin-dark', shadeHex(o.skin, -14)),
      hair: __v('hair', o.hair), hairLight: __v('hair-light', shadeHex(o.hair, 18)),
    };
  };
`,
  ctx,
);

const SENTINEL = "@@HEAD@@";
const run = (code) => vm.runInContext(code, ctx);
const tidy = (s) =>
  s
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\s*\n\s*/g, "")
    .replace(/>\s+</g, "><")
    .trim();

const poseIds = run("POSES.map(p => p.id)");
const expressionIds = run("EXPRESSIONS.map(e => e.id)");

const base = run("({ ...state, headset: true, badge: true, showProp: true, expression: 'happy' })");
ctx.__base = base;

const innerOf = (svg) => svg.slice(svg.indexOf(">") + 1, svg.lastIndexOf("</svg>"));

run("var __origHead = buildHeadSVG;");

const poses = {};
for (const id of poseIds) {
  ctx.__id = id;
  run(`buildHeadSVG = () => '${SENTINEL}';`);
  const svg = tidy(innerOf(run("generateMidoraSVG(__id, __base, false, true)")));
  const [back, frontRaw] = svg.split(SENTINEL);
  run("buildHeadSVG = __origHead;");
  const head = run("__origHead(resolveTokens(__base, true), __base, __id)");
  const headTransform = /<g transform="([^"]*)">/.exec(head)?.[1] ?? "";

  let front = frontRaw
    .replace(/class="midora-dot-(\d)"/g, (_, n) => `class="midora-agent-dot" style="animation-delay:${(Number(n) - 1) * 0.2}s"`)
    .replace(/midora-eyes/g, "midora-agent-eyes");

  if (id === "waving") {
    // First two shapes are the resting arm + hand; the rest is the waving arm and its motion lines.
    const items = front.split(/(?=<(?:path|circle|rect|text|line|ellipse|g)\b)/);
    front = items.slice(0, 2).join("") + `<g class="midora-agent-wave">${items.slice(2).join("")}</g>`;
  }
  poses[id] = { back, front, headTransform };
}

// Not in the studio pack: a "stop / careful" pose for warnings.
const S = (n) => `var(--agent-${n})`;
poses.warning = {
  back: poses.waving.back,
  headTransform: "rotate(-3 140 82)",
  front: tidy(`
    <path d="M113 128 Q99 152 104 178" fill="none" stroke="${S("primary", "#0F172A")}" stroke-width="15" stroke-linecap="round"/>
    <circle cx="105" cy="180" r="7.5" fill="${S("skin", "#E0A382")}"/>
    <path d="M167 128 Q192 130 198 100" fill="none" stroke="${S("primary", "#0F172A")}" stroke-width="15" stroke-linecap="round"/>
    <rect x="189" y="72" width="18" height="30" rx="8" fill="${S("skin", "#E0A382")}"/>
    <g class="midora-agent-sign">
      <path d="M236 48 L256 84 H216 Z" fill="#F59E0B" stroke="#FFFFFF" stroke-width="2.5" stroke-linejoin="round"/>
      <line x1="236" y1="58" x2="236" y2="72" stroke="#0F172A" stroke-width="3.2" stroke-linecap="round"/>
      <circle cx="236" cy="78" r="2" fill="#0F172A"/>
    </g>`),
};

const heads = {};
for (const e of expressionIds) {
  ctx.__e = e;
  const head = run("__origHead(resolveTokens(__base, true), { ...__base, expression: __e }, 'headset-active')");
  heads[e] = tidy(head)
    .replace('<g transform="">', "<g>")
    .replace(/midora-eyes/g, "midora-agent-eyes");
}

run(`buildHeadSVG = () => '${SENTINEL}';`);
const avatarSvg = tidy(innerOf(run("generateAvatarSVG(__base, false, true)")));
const [avatarBack] = avatarSvg.split(SENTINEL);
const avatar = avatarBack.replace(
  /<rect x="86" y="38" width="108" height="108"[^>]*\/>/,
  `<rect x="86" y="38" width="108" height="108" fill="${S("tint", "#D8EEEC")}"/>`,
);

// Legs/torso are identical for every pose except celebrating (jumping legs): store each once.
const backs = {};
const backKeys = new Map();
for (const [id, pose] of Object.entries(poses)) {
  if (!backKeys.has(pose.back)) backKeys.set(pose.back, id === "celebrating" ? "jump" : "stand");
  const key = backKeys.get(pose.back);
  backs[key] = pose.back;
  pose.back = key;
}
if (Object.keys(backs).length !== 2) throw new Error("Expected exactly two body variants, got " + Object.keys(backs));

const ids = [...poseIds, "warning"];
const out = `// GENERATED by scripts/generate-agent-poses.mjs from midora_agent_pack_studio.html — do not edit by hand.
// Shapes only: every themed colour is a --agent-* CSS variable (defaults in globals.css, per-shop in agentTheme.ts).

export const AGENT_POSE_IDS = ${JSON.stringify(ids)} as const;
export type AgentPoseId = (typeof AGENT_POSE_IDS)[number];

export const AGENT_EXPRESSION_IDS = ${JSON.stringify(expressionIds)} as const;
export type AgentExpressionId = (typeof AGENT_EXPRESSION_IDS)[number];

export const AGENT_BACKS = ${JSON.stringify(backs)} as const;

export const AGENT_POSES: Record<AgentPoseId, { back: keyof typeof AGENT_BACKS; front: string; headTransform: string }> = ${JSON.stringify(poses)};

export const AGENT_HEADS: Record<AgentExpressionId, string> = ${JSON.stringify(heads)};

export const AGENT_AVATAR_BACK = ${JSON.stringify(avatar)};
`;
fs.writeFileSync(outUrl, out);
console.log(`Wrote ${ids.length} poses, ${expressionIds.length} expressions (${(out.length / 1024).toFixed(1)} KB)`);
