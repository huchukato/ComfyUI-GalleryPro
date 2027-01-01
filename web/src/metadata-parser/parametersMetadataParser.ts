import type { Metadata } from "../types";
import type { MetadataExtractionPass } from "./metadataParser";

// Parses the A1111/Civitai "parameters" text chunk written by save nodes like
// Pixaroma's SaveImage. Format:
//   <positive>
//   Negative prompt: <negative>
//   Steps: 30, Sampler: er_sde, Schedule type: Simple, CFG scale: 4.0, Seed: 1, Model: x, ...
const KV_KEYS = [
    "Steps", "Sampler", "Schedule type", "Scheduler", "CFG scale", "Seed",
    "Size", "Model hash", "Model", "VAE hash", "VAE", "Lora hashes",
    "Clip skip", "Version", "Hires upscale", "Hires steps", "Hires upscaler",
    "Denoising strength", "RNG", "NGMS",
];

type ParsedParameters = {
    positive: string;
    negative: string;
    kv: Record<string, string>;
    loras: string;
};

const KV_KEY_RE = new RegExp(`(${KV_KEYS.join("|")})\\s*:\\s*`, "g");
const KV_START_RE = new RegExp(`(?:^|\\n)\\s*${KV_KEY_RE.source}`);

function parseParameters(raw: unknown): ParsedParameters | null {
    if (typeof raw !== "string" || !KV_START_RE.test(raw)) return null;

    const kvStart = raw.search(KV_START_RE);
    const head = raw.slice(0, kvStart).replace(/\s+$/, "");
    const kvText = raw.slice(kvStart);

    let positive = head;
    let negative = "";
    const negMatch = head.match(/(?:^|\n)\s*Negative prompt:\s*/);
    if (negMatch && negMatch.index !== undefined) {
        positive = head.slice(0, negMatch.index).replace(/\s+$/, "");
        negative = head.slice(negMatch.index + negMatch[0].length);
    }

    // Walk "Key: value" pairs — a value ends at the ", " preceding the next known key
    const kv: Record<string, string> = {};
    const marks: { key: string; valStart: number }[] = [];
    let m: RegExpExecArray | null;
    KV_KEY_RE.lastIndex = 0;
    while ((m = KV_KEY_RE.exec(kvText)) !== null) {
        marks.push({ key: m[1], valStart: m.index + m[0].length });
    }
    for (let i = 0; i < marks.length; i++) {
        let valEnd = kvText.length;
        if (i + 1 < marks.length) {
            const nextKeyStart = marks[i + 1].valStart - marks[i + 1].key.length - 2;
            const comma = kvText.lastIndexOf(",", marks[i + 1].valStart);
            valEnd = comma > marks[i].valStart && comma < marks[i + 1].valStart ? comma : nextKeyStart;
        }
        kv[marks[i].key] = kvText.slice(marks[i].valStart, valEnd).trim().replace(/^"+|"+$/g, "");
    }

    const loraTags = [...(positive + "\n" + negative).matchAll(/<lora:[^>]+>/g)].map((t) => t[0]);

    return { positive, negative, kv, loras: loraTags.join(", ") };
}

export const extractByParameters: MetadataExtractionPass = {
    model(metadata: Metadata) { return parseParameters((metadata as any).parameters)?.kv["Model"] || null; },
    seed(metadata: Metadata) { return parseParameters((metadata as any).parameters)?.kv["Seed"] || null; },
    positive(metadata: Metadata) {
        const p = parseParameters((metadata as any).parameters)?.positive;
        return p ? p.replace(/<lora:[^>]+>/g, "").replace(/(,\s*)+,/g, ",").replace(/^[\s,]+|[\s,]+$/g, "") || null : null;
    },
    negative(metadata: Metadata) { return parseParameters((metadata as any).parameters)?.negative || null; },
    sampler(metadata: Metadata) { return parseParameters((metadata as any).parameters)?.kv["Sampler"] || null; },
    scheduler(metadata: Metadata) {
        const kv = parseParameters((metadata as any).parameters)?.kv;
        return kv?.["Schedule type"] || kv?.["Scheduler"] || null;
    },
    steps(metadata: Metadata) { return parseParameters((metadata as any).parameters)?.kv["Steps"] || null; },
    cfg_scale(metadata: Metadata) { return parseParameters((metadata as any).parameters)?.kv["CFG scale"] || null; },
    loras(metadata: Metadata) { return parseParameters((metadata as any).parameters)?.loras || null; },
};
