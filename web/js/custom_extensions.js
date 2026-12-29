// Hot-Loadable Pure-Code Extension Registry for 3D Story Video Studio (v2.7.0)
// Allows local Antigravity (via agy CLI or story-3d-studio MCP) to add new 3D scenes,
// 2D stickman props, custom 2D poses/actions, and visual story overlays without restarting!

export function stripExtNorm(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

function normalizeAliases(aliases, fallback = "") {
  const raw = Array.isArray(aliases) ? aliases : [];
  const out = new Set();
  for (const a of raw) {
    const n = stripExtNorm(a);
    if (n) out.add(n);
  }
  const fb = stripExtNorm(fallback);
  if (fb) out.add(fb);
  return [...out];
}

function _matchAlias(normStr, map) {
  const s = stripExtNorm(normStr);
  if (!s) return "";
  // Exact key or exact alias match first
  for (const [key, item] of map.entries()) {
    if (s === stripExtNorm(key) || s === stripExtNorm(item.label)) return key;
    if (item.aliases.includes(s)) return key;
  }
  // Substring match (longest alias wins)
  let bestKey = "";
  let bestLen = 0;
  for (const [key, item] of map.entries()) {
    const kNorm = stripExtNorm(key).replace(/_/g, " ");
    if (kNorm.length >= 3 && s.includes(kNorm) && kNorm.length > bestLen) {
      bestKey = key;
      bestLen = kNorm.length;
    }
    for (const al of item.aliases) {
      if (al.length >= 2 && s.includes(al) && al.length > bestLen) {
        bestKey = key;
        bestLen = al.length;
      }
    }
  }
  return bestKey;
}

const DUP_OVERHEAD_RE = /^(?:con_so_\d+|con_so_trao_doi|so_tren_dau|so_phat_sang_tren_dau|dem_tren_dau)/;
const BLOCKED_EXT_KEYS = new Set(["san_tron_truot_chan_fx", "truot_chan_dap_thung_rac_fx", "truot_chan_dap_thung_rac"]);

export function isDuplicateOverheadExtension(kind, def = {}) {
  const key = stripExtNorm(def.key || "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  if (BLOCKED_EXT_KEYS.has(key)) return true;
  if (kind !== "props2d" && kind !== "overlays2d") return false;
  const lbl = stripExtNorm(def.label || "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  return DUP_OVERHEAD_RE.test(key) || DUP_OVERHEAD_RE.test(lbl);
}

class Studio3DExtensionsRegistry {
  constructor() {
    this.revision = 0;
    this.scenes = new Map();
    this.props2d = new Map();
    this.actions2d = new Map();
    this.overlays2d = new Map();
  }

  clear() {
    this.scenes.clear();
    this.props2d.clear();
    this.actions2d.clear();
    this.overlays2d.clear();
  }

  setRevision(rev) {
    this.revision = Number(rev) || 0;
  }

  registerScene(def = {}) {
    const key = stripExtNorm(def.key).replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
    if (!key || typeof def.build !== "function") return false;
    this.scenes.set(key, {
      key,
      label: String(def.label || key),
      aliases: normalizeAliases(def.aliases, def.label || key.replace(/_/g, " ")),
      skyColor: typeof def.skyColor === "number" ? def.skyColor : 0xbfe6ff,
      build: def.build,
    });
    return true;
  }

  registerProp2D(def = {}) {
    if (isDuplicateOverheadExtension("props2d", def)) return false;
    const key = stripExtNorm(def.key).replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
    if (!key || typeof def.draw !== "function") return false;
    const validAnchors = new Set(["hand_r", "hand_both", "head_top", "ground"]);
    this.props2d.set(key, {
      key,
      label: String(def.label || key),
      aliases: normalizeAliases(def.aliases, def.label || key.replace(/_/g, " ")),
      anchor: validAnchors.has(def.anchor) ? def.anchor : "hand_r",
      draw: def.draw,
    });
    return true;
  }

  registerAction2D(def = {}) {
    const key = stripExtNorm(def.key).replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
    if (BLOCKED_EXT_KEYS.has(key)) return false;
    if (!key || typeof def.applyPose !== "function") return false;
    this.actions2d.set(key, {
      key,
      label: String(def.label || key),
      aliases: normalizeAliases(def.aliases, def.label || key.replace(/_/g, " ")),
      applyPose: def.applyPose,
    });
    return true;
  }

  registerOverlay2D(def = {}) {
    if (isDuplicateOverheadExtension("overlays2d", def)) return false;
    const key = stripExtNorm(def.key).replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
    if (!key || typeof def.draw !== "function") return false;
    this.overlays2d.set(key, {
      key,
      label: String(def.label || key),
      description: String(def.description || ""),
      matchKeywords: Array.isArray(def.matchKeywords)
        ? def.matchKeywords.map((k) => stripExtNorm(k)).filter(Boolean)
        : [],
      draw: def.draw,
    });
    return true;
  }

  hasScene(key) {
    return this.scenes.has(key);
  }

  matchLocation(normStr) {
    return _matchAlias(normStr, this.scenes);
  }

  buildScene(key, root, THREE, helpers, timeOfDay = "sang", labels = {}) {
    const item = this.scenes.get(key);
    if (!item) return null;
    try {
      const res = item.build(root, THREE, helpers, timeOfDay, labels);
      return {
        skyColor: res && typeof res.skyColor === "number" ? res.skyColor : item.skyColor,
        extra: res && typeof res === "object" ? res : { clock: null },
      };
    } catch (err) {
      console.warn("[Studio3DExtensions] scene error:", key, err);
      return null;
    }
  }

  hasProp2D(key) {
    return this.props2d.has(key);
  }

  getProp2D(key) {
    return this.props2d.get(key) || null;
  }

  matchProp2D(normStr) {
    return _matchAlias(normStr, this.props2d);
  }

  drawProp2D(key, ctx, x, y, opts = {}) {
    const item = this.props2d.get(key);
    if (!item) return false;
    try {
      ctx.save();
      item.draw(ctx, x, y, opts);
      ctx.restore();
      return true;
    } catch (err) {
      ctx.restore();
      console.warn("[Studio3DExtensions] prop2d error:", key, err);
      return false;
    }
  }

  hasAction2D(key) {
    return this.actions2d.has(key);
  }

  matchAction2D(normStr) {
    return _matchAlias(normStr, this.actions2d);
  }

  applyAction2D(key, poseState, tStep, u) {
    const item = this.actions2d.get(key);
    if (!item) return poseState;
    try {
      const out = item.applyPose(poseState, tStep, u);
      return out && typeof out === "object" ? out : poseState;
    } catch (err) {
      console.warn("[Studio3DExtensions] action2d error:", key, err);
      return poseState;
    }
  }

  renderOverlays2D(ctx, api = {}) {
    const storyNorm = stripExtNorm(api.storyNorm || "");
    const beatNorm = stripExtNorm(api.beatNorm || "");
    const hasBuiltinOverhead = Boolean(api.ev && api.ev.overheadNumbers && Object.keys(api.ev.overheadNumbers).length > 0);
    for (const [key, item] of this.overlays2d.entries()) {
      if (hasBuiltinOverhead && isDuplicateOverheadExtension("overlays2d", item)) continue;
      const kw = item.matchKeywords;
      const shouldRun =
        !kw.length ||
        kw.some((k) => storyNorm.includes(k) || beatNorm.includes(k));
      if (!shouldRun) continue;
      try {
        ctx.save();
        item.draw(ctx, api);
        ctx.restore();
      } catch (err) {
        ctx.restore();
        console.warn("[Studio3DExtensions] overlay2d error:", key, err);
      }
    }
  }

  getCatalogSummary() {
    return {
      revision: this.revision,
      scenes: [...this.scenes.values()].map((s) => ({
        key: s.key,
        label: s.label,
        aliases: s.aliases,
      })),
      props2d: [...this.props2d.values()].map((p) => ({
        key: p.key,
        label: p.label,
        aliases: p.aliases,
        anchor: p.anchor,
      })),
      actions2d: [...this.actions2d.values()].map((a) => ({
        key: a.key,
        label: a.label,
        aliases: a.aliases,
      })),
      overlays2d: [...this.overlays2d.values()].map((o) => ({
        key: o.key,
        label: o.label,
        description: o.description,
        matchKeywords: o.matchKeywords,
      })),
    };
  }
}

export const Studio3DExtensions = new Studio3DExtensionsRegistry();
if (typeof window !== "undefined") {
  window.Studio3DExtensions = Studio3DExtensions;
}

export async function loadCustomExtensions(baseUrl = "") {
  const url = `${baseUrl}/api/custom-extensions.js?t=${Date.now()}`;
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return Studio3DExtensions.getCatalogSummary();
    const code = await res.text();
    Studio3DExtensions.clear();
    if (code && code.trim()) {
      // Execute registered pure-code extensions in isolated function scope
      const fn = new Function("Studio3DExtensions", code);
      fn(Studio3DExtensions);
    }
  } catch (err) {
    console.warn("[Studio3DExtensions] Failed loading custom extensions:", err);
  }
  return Studio3DExtensions.getCatalogSummary();
}
