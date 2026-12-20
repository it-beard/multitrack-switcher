/**
 * Cuts a multi-camera clip inside a Premiere project file.
 *
 * Premiere has no scripting API for switching the active camera of a
 * multi-camera clip, so this works on the project file itself (gzipped XML).
 * The one long multicam clip is replaced by one clip per shot, each with its
 * own camera angle, exactly what Premiere writes when you cut a multicam clip
 * by hand.
 *
 * A project file is a flat list of objects that point at each other:
 *
 *   Sequence -> VideoTrackGroup -> VideoClipTrack -> TrackItem (reference)
 *     -> VideoClipTrackItem (position in the timeline)
 *          -> VideoComponentChain (effects)
 *          -> SubClip -> VideoClip (source range, IsMulticam, SelectedTrackIndex)
 *
 * The file is edited as text, not parsed into a tree: project files are often
 * hundreds of megabytes, and leaving every byte we do not understand exactly
 * as Premiere wrote it is the safest thing we can do.
 */

export class PrprojError extends Error {}

/** One shot of the cut, in ticks of the sequence that holds the multicam clip. */
export interface MulticamCut {
  start: bigint;
  end: bigint;
  /** Camera angle: index of the video track inside the multicam source sequence. */
  angle: number;
}

export interface MulticamTarget {
  /** Timeline position of the multicam clip that is to be cut, in ticks. */
  start: bigint;
  end: bigint;
  /** Id of the sequence that holds the clip, to tell look-alikes apart. */
  sequenceId?: string;
  /**
   * Also accept a nested sequence that multi-camera is not switched on for,
   * and switch it on (what Multi-Camera > Enable does in Premiere).
   */
  enableMulticam?: boolean;
}

export interface RewriteResult {
  xml: string;
  pieces: number;
  /** Object ids that were replaced, for the log. */
  replaced: { trackItem: string; subClip: string; videoClip: string; chain: string };
}

/** One object of the project: a direct child of the root element. */
interface Entry {
  tag: string;
  /** Numeric `ObjectID`, the name other objects refer to it by. */
  id: string | null;
  /** `ObjectUID`, used by sequences, tracks and media. */
  uid: string | null;
  start: number;
  end: number;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Where every object of a project file starts and ends.
 *
 * Only direct children of the root are project objects. Some of them (the
 * project's own view settings, for one) carry nested objects that are numbered
 * separately, so a plain search for `ObjectID="215"` can land on the wrong
 * thing. Premiere writes every element on its own line, indented by depth,
 * which makes the direct children easy to pick out.
 */
class ProjectFile {
  readonly xml: string;
  readonly entries: Entry[] = [];
  /** Line break plus the indentation of a project object. */
  readonly lead: string;
  private readonly byId = new Map<string, Entry>();
  private highest = 0;

  constructor(xml: string) {
    this.xml = xml;
    const root = /<PremiereData\b[^>]*>/.exec(xml);
    const rootEnd = xml.lastIndexOf("</PremiereData>");
    if (!root || rootEnd < 0) throw new PrprojError("This does not look like a Premiere project file.");
    const bodyStart = root.index + root[0].length;
    const lead = /^\s*?(\r?\n[ \t]+)</.exec(xml.slice(bodyStart, bodyStart + 400))?.[1];
    if (!lead) throw new PrprojError("Unexpected project layout: the objects are not on lines of their own. Save the project in Premiere and try again.");
    this.lead = lead;

    const opening = new RegExp(`${escapeRegExp(lead)}<([A-Za-z0-9_.]+)\\b([^>]*)>`, "g");
    opening.lastIndex = bodyStart;
    const found: Array<{ entry: Entry; openEnd: number; selfClosing: boolean }> = [];
    for (let m = opening.exec(xml); m && m.index < rootEnd; m = opening.exec(xml)) {
      const attributes = m[2];
      found.push({
        entry: {
          tag: m[1],
          id: /\bObjectID="(\d+)"/.exec(attributes)?.[1] ?? null,
          uid: /\bObjectUID="([^"]+)"/.exec(attributes)?.[1] ?? null,
          start: m.index + lead.length,
          end: m.index + m[0].length,
        },
        openEnd: m.index + m[0].length,
        selfClosing: attributes.endsWith("/"),
      });
    }
    found.forEach(({ entry, openEnd, selfClosing }, i) => {
      if (!selfClosing) {
        // The object ends with its last closing tag before the next object starts.
        const limit = i + 1 < found.length ? found[i + 1].entry.start - lead.length : rootEnd;
        const close = `</${entry.tag}>`;
        const at = xml.lastIndexOf(close, limit - close.length);
        if (at < openEnd) throw new PrprojError(`Unexpected project structure: <${entry.tag}> is not closed.`);
        entry.end = at + close.length;
      }
      this.entries.push(entry);
      if (entry.id !== null && !this.byId.has(entry.id)) this.byId.set(entry.id, entry);
    });
    for (const m of xml.matchAll(/\bObjectID="(\d+)"/g)) this.highest = Math.max(this.highest, Number(m[1]));
  }

  text(entry: Entry): string {
    return this.xml.slice(entry.start, entry.end);
  }

  object(id: string | null, tag?: string): Entry | null {
    const entry = id === null ? undefined : this.byId.get(id);
    return entry && (!tag || entry.tag === tag) ? entry : null;
  }

  /** The object that contains this position of the file. */
  ownerAt(position: number): Entry | null {
    let low = 0;
    let high = this.entries.length - 1;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (this.entries[middle].start <= position) low = middle;
      else high = middle - 1;
    }
    const entry = this.entries[low];
    return entry && entry.start <= position && position < entry.end ? entry : null;
  }

  /** Ids that are declared inside the object and only mean something there. */
  localIds(entry: Entry): Set<string> {
    const text = this.text(entry);
    const inner = text.slice(text.indexOf(">") + 1);
    return new Set(Array.from(inner.matchAll(/\bObjectID="(\d+)"/g), (m) => m[1]));
  }

  /** An id no object uses yet. */
  nextId(): string {
    return String(++this.highest);
  }
}

function attribute(openTag: string, name: string): string | null {
  const match = new RegExp(`\\b${name}="([^"]*)"`).exec(openTag);
  return match ? match[1] : null;
}

function elementText(block: string, tag: string): string | null {
  const match = new RegExp(`<${tag}>([^<]*)</${tag}>`).exec(block);
  return match ? match[1] : null;
}

function referenceIn(block: string, tag: string): string | null {
  const match = new RegExp(`<${tag}\\b[^>]*\\bObjectRef="(\\d+)"`).exec(block);
  return match ? match[1] : null;
}

/**
 * Sets `<tag>value</tag>`. Premiere leaves out values that are zero, so the
 * element may have to be added: before the sibling `before`, else after the
 * sibling `after`, else as the last child of `parent`; always on a line of
 * its own with the indentation of its neighbours.
 */
function setElement(block: string, tag: string, value: string, place: { parent: string; before?: string; after?: string }): string {
  const pattern = new RegExp(`<${tag}>[^<]*</${tag}>`);
  const element = `<${tag}>${value}</${tag}>`;
  if (pattern.test(block)) return block.replace(pattern, element);

  const newline = block.includes("\r\n") ? "\r\n" : "\n";
  const indentAt = (index: number) => /[ \t]*$/.exec(block.slice(0, index))?.[0] ?? "";

  const before = place.before ? block.indexOf(`<${place.before}>`) : -1;
  if (before >= 0) return `${block.slice(0, before)}${element}${newline}${indentAt(before)}${block.slice(before)}`;

  const after = place.after ? new RegExp(`<${place.after}>[^<]*</${place.after}>`).exec(block) : null;
  if (after) {
    const end = after.index + after[0].length;
    return `${block.slice(0, end)}${newline}${indentAt(after.index)}${element}${block.slice(end)}`;
  }

  const close = block.indexOf(`</${place.parent}>`);
  if (close < 0) throw new PrprojError(`Unexpected project structure: no </${place.parent}> to put <${tag}> into.`);
  const indent = indentAt(close);
  // One step deeper than the closing tag of the parent.
  const step = indent.includes("\t") || indent === "" ? "\t" : "  ";
  return `${block.slice(0, close)}${step}${element}${newline}${indent}${block.slice(close)}`;
}

function setObjectId(block: string, id: string): string {
  return block.replace(/\bObjectID="\d+"/, `ObjectID="${id}"`);
}

function setReference(block: string, tag: string, id: string): string {
  const pattern = new RegExp(`(<${tag}\\b[^>]*\\bObjectRef=")\\d+(")`);
  if (!pattern.test(block)) throw new PrprojError(`Unexpected project structure: no <${tag} ObjectRef> found.`);
  return block.replace(pattern, `$1${id}$2`);
}

/** Start and end of a track item; Premiere leaves out values that are zero. */
function trackItemTimes(block: string): { start: bigint; end: bigint } | null {
  const inner = /<TrackItem\b[^>]*>([\s\S]*?)<\/TrackItem>/.exec(block);
  if (!inner) return null;
  const end = elementText(inner[1], "End");
  if (end === null) return null;
  return { start: BigInt(elementText(inner[1], "Start") ?? "0"), end: BigInt(end) };
}

function uuid(random: () => number): string {
  const hex = (count: number) => Array.from({ length: count }, () => Math.floor(random() * 16).toString(16)).join("");
  return `${hex(8)}-${hex(4)}-4${hex(3)}-${"89ab"[Math.floor(random() * 4)]}${hex(3)}-${hex(12)}`;
}

/** Id of the sequence whose video track holds the given track item. */
function owningSequence(file: ProjectFile, trackItemId: string): string | null {
  /** First object of kind `tag` that contains the text `needle`. */
  const holder = (needle: string, tag: string): Entry | null => {
    for (let at = file.xml.indexOf(needle); at >= 0; at = file.xml.indexOf(needle, at + 1)) {
      const owner = file.ownerAt(at);
      if (owner && owner.tag === tag) return owner;
    }
    return null;
  };
  const track = holder(`ObjectRef="${trackItemId}"`, "VideoClipTrack");
  const group = track?.uid ? holder(`ObjectURef="${track.uid}"`, "VideoTrackGroup") : null;
  const sequence = group?.id ? holder(`ObjectRef="${group.id}"`, "Sequence") : null;
  return sequence?.uid ?? null;
}

/**
 * Ids of an object and everything it owns: the objects it points at through
 * a numeric ObjectRef, and theirs.
 */
function ownedObjects(file: ProjectFile, id: string, into: string[] = []): string[] {
  if (into.includes(id)) return into;
  const entry = file.object(id);
  if (!entry) throw new PrprojError(`Unexpected project structure: object ${id} is referenced but missing.`);
  into.push(id);
  const local = file.localIds(entry);
  for (const m of file.text(entry).matchAll(/\bObjectRef="(\d+)"/g)) if (!local.has(m[1])) ownedObjects(file, m[1], into);
  return into;
}

/** Copies the objects under fresh ids, keeping the references between them. Returns old id -> new id. */
function cloneObjects(file: ProjectFile, ids: string[], created: string[]): Map<string, string> {
  const copies = new Map<string, string>();
  for (const id of ids) copies.set(id, file.nextId());
  for (const id of ids) {
    const entry = file.object(id)!;
    const local = file.localIds(entry);
    const text = setObjectId(file.text(entry), copies.get(id)!);
    created.push(text.replace(/\bObjectRef="(\d+)"/g, (whole, ref: string) => (local.has(ref) || !copies.has(ref) ? whole : `ObjectRef="${copies.get(ref)}"`)));
  }
  return copies;
}

/**
 * Replaces the multicam clip described by `target` with one clip per cut.
 * `cuts` must be sorted, gapless and cover the clip exactly.
 */
export function rewriteMulticam(xml: string, target: MulticamTarget, cuts: MulticamCut[], random: () => number = Math.random): RewriteResult {
  if (cuts.length === 0) throw new PrprojError("There are no cuts to apply.");
  if (cuts[0].start !== target.start || cuts[cuts.length - 1].end !== target.end) {
    throw new PrprojError("The cuts do not cover the multicam clip from its first to its last frame.");
  }
  for (let i = 0; i < cuts.length; i++) {
    if (cuts[i].end <= cuts[i].start) throw new PrprojError(`Cut ${i + 1} is empty.`);
    if (i > 0 && cuts[i].start !== cuts[i - 1].end) throw new PrprojError(`There is a gap before cut ${i + 1}.`);
  }
  const file = new ProjectFile(xml);

  // 1. Find the multicam clip: right position in the timeline, multicam source.
  interface Candidate {
    trackItem: Entry;
    subClip: Entry;
    videoClip: Entry;
  }
  const candidates: Candidate[] = [];
  const plainNests: Candidate[] = [];
  let notMulticam = 0;
  for (const trackItem of file.entries) {
    if (trackItem.tag !== "VideoClipTrackItem" || trackItem.id === null) continue;
    const text = file.text(trackItem);
    const times = trackItemTimes(text);
    if (!times || times.start !== target.start || times.end !== target.end) continue;
    const subClip = file.object(referenceIn(text, "SubClip"), "SubClip");
    const videoClip = subClip && file.object(referenceIn(file.text(subClip), "Clip"), "VideoClip");
    if (!subClip || !videoClip) continue;
    if (elementText(file.text(videoClip), "IsMulticam") === "true") candidates.push({ trackItem, subClip, videoClip });
    else if (file.object(referenceIn(file.text(videoClip), "Source"))?.tag === "VideoSequenceSource") plainNests.push({ trackItem, subClip, videoClip });
    else notMulticam++;
  }
  // Real multicam clips win; plain nested sequences only count when asked for.
  if (candidates.length === 0 && target.enableMulticam) candidates.push(...plainNests);
  else notMulticam += plainNests.length;

  let matches = candidates;
  if (matches.length > 1 && target.sequenceId) {
    const wanted = target.sequenceId.toLowerCase();
    matches = matches.filter((c) => owningSequence(file, c.trackItem.id!)?.toLowerCase() === wanted);
  }
  if (matches.length === 0) {
    throw new PrprojError(
      candidates.length > 0
        ? "The multicam clip was found, but not in the open sequence."
        : notMulticam > 0
          ? "The clip is a nested sequence, but multi-camera is not switched on for it. Right-click the clip in the timeline, choose Multi-Camera > Enable, and try again."
          : "The multicam clip was not found in the saved project file. Make sure the clip has not been cut or moved since the analysis.",
    );
  }
  if (matches.length > 1) {
    throw new PrprojError(`${matches.length} identical multicam clips sit at the same position; cannot tell which one to cut.`);
  }
  const { trackItem, subClip, videoClip } = matches[0];
  const trackItemId = trackItem.id!;
  const trackItemText = file.text(trackItem);
  const subClipText = file.text(subClip);
  const videoClipText = file.text(videoClip);

  const chainId = referenceIn(trackItemText, "Components");
  if (!chainId) throw new PrprojError("Unexpected project structure: the multicam clip has no component chain.");
  // Effects on the clip are owned by its component chain; every piece gets its own copy.
  const chainIds = ownedObjects(file, chainId);
  if (chainIds.includes(trackItemId) || chainIds.includes(subClip.id!) || chainIds.includes(videoClip.id!)) {
    throw new PrprojError("Unexpected project structure: the effects of the multicam clip point back at the clip.");
  }

  const sourceIn = BigInt(elementText(videoClipText, "InPoint") ?? "0");

  // 2. One set of objects per cut, under ids above everything the project uses.
  const created: string[] = [];
  const pieceIds: string[] = [];
  for (const cut of cuts) {
    const newClipId = file.nextId();
    const newSubClipId = file.nextId();
    const newTrackItemId = file.nextId();

    let clip = setObjectId(videoClipText, newClipId);
    clip = setElement(clip, "OutPoint", String(sourceIn + (cut.end - target.start)), { parent: "Clip", before: "IsMulticam" });
    clip = setElement(clip, "InPoint", String(sourceIn + (cut.start - target.start)), { parent: "Clip", before: "OutPoint" });
    clip = setElement(clip, "IsMulticam", "true", { parent: "Clip", after: "OutPoint" });
    clip = setElement(clip, "SelectedTrackIndex", String(cut.angle), { parent: "Clip", after: "IsMulticam" });
    clip = setElement(clip, "ClipID", uuid(random), { parent: "Clip", before: "InPoint" });

    const sub = setReference(setObjectId(subClipText, newSubClipId), "Clip", newClipId);

    const newChainId = cloneObjects(file, chainIds, created).get(chainId)!;

    let item = setObjectId(trackItemText, newTrackItemId);
    item = setReference(item, "Components", newChainId);
    item = setReference(item, "SubClip", newSubClipId);
    item = setElement(item, "End", String(cut.end), { parent: "TrackItem" });
    item = setElement(item, "Start", String(cut.start), { parent: "TrackItem", before: "End" });

    created.push(clip, sub, item);
    pieceIds.push(newTrackItemId);
  }

  // 3. Who points at the objects that are being replaced?
  const originals = [trackItemId, subClip.id!, videoClip.id!, ...chainIds];
  const referrers = new Map<string, Array<{ at: number; owner: Entry }>>(originals.map((id) => [id, []]));
  for (const m of xml.matchAll(/\bObjectRef="(\d+)"/g)) {
    const list = referrers.get(m[1]);
    if (!list) continue;
    const owner = file.ownerAt(m.index);
    // A reference inside an object that numbers its own parts is not about ours.
    if (owner && !file.localIds(owner).has(m[1])) list.push({ at: m.index, owner });
  }

  // The originals go, unless something we do not replace still uses them.
  const removed = new Set([trackItemId]);
  for (let changed = true; changed; ) {
    changed = false;
    for (const id of originals) {
      if (removed.has(id) || !referrers.get(id)!.every((r) => r.owner.id !== null && removed.has(r.owner.id))) continue;
      removed.add(id);
      changed = true;
    }
  }

  // 4. Collect all edits against the original text.
  const edits: Array<{ start: number; end: number; text: string }> = [];
  edits.push({ start: trackItem.start, end: trackItem.end, text: created.join(file.lead) });
  for (const id of removed) {
    if (id === trackItemId) continue;
    const entry = file.object(id)!;
    edits.push({ start: entry.start - file.lead.length, end: entry.end, text: "" });
  }

  // 5. The track's list of items: the one entry becomes many, renumbered.
  //    Whatever else mentions the clip (a link to its audio) follows the first piece.
  let trackListFound = false;
  for (const { at, owner } of referrers.get(trackItemId)!) {
    const listStart = owner.tag === "VideoClipTrack" ? xml.lastIndexOf("<TrackItems", at) : -1;
    const listClose = listStart >= owner.start ? xml.indexOf("</TrackItems>", at) : -1;
    if (listStart < owner.start || listClose < 0 || listClose > owner.end) {
      const attribute = `ObjectRef="${trackItemId}"`;
      edits.push({ start: at, end: at + attribute.length, text: `ObjectRef="${pieceIds[0]}"` });
      continue;
    }
    if (trackListFound) throw new PrprojError("Unexpected project structure: the multicam clip is listed in two tracks.");
    trackListFound = true;
    const listEnd = listClose + "</TrackItems>".length;
    const elementStart = xml.lastIndexOf("<", at);
    const indent = /[ \t]*$/.exec(xml.slice(0, elementStart))?.[0] ?? "";
    const separator = `${file.lead.startsWith("\r") ? "\r\n" : "\n"}${indent}`;
    let index = 0;
    const renumbered = xml.slice(listStart, listEnd).replace(/<TrackItem\b[^>]*\/>/g, (entry) => {
      const renumber = (text: string) => text.replace(/\bIndex="\d+"/, `Index="${index++}"`);
      if (attribute(entry, "ObjectRef") !== trackItemId) return renumber(entry);
      return pieceIds.map((id) => renumber(entry.replace(`ObjectRef="${trackItemId}"`, `ObjectRef="${id}"`))).join(separator);
    });
    edits.push({ start: listStart, end: listEnd, text: renumbered });
  }
  if (!trackListFound) throw new PrprojError("Unexpected project structure: the multicam clip is not listed in any video track.");

  // 6. Apply front to back, in one pass over the text.
  edits.sort((a, b) => a.start - b.start);
  const parts: string[] = [];
  let cursor = 0;
  for (const edit of edits) {
    if (edit.start < cursor) throw new PrprojError("Unexpected project structure: objects of the multicam clip overlap.");
    parts.push(xml.slice(cursor, edit.start), edit.text);
    cursor = edit.end;
  }
  parts.push(xml.slice(cursor));

  return {
    xml: parts.join(""),
    pieces: cuts.length,
    replaced: { trackItem: trackItemId, subClip: subClip.id!, videoClip: videoClip.id!, chain: chainId },
  };
}

/** Ids and names of all sequences in a project file, for diagnostics. */
export function listSequences(xml: string): Array<{ id: string; name: string }> {
  const file = new ProjectFile(xml);
  return file.entries
    .filter((entry) => entry.tag === "Sequence" && entry.uid !== null)
    .map((entry) => ({ id: entry.uid!, name: elementText(file.text(entry), "Name") ?? "" }));
}
