import assert from "node:assert/strict";
import { test } from "node:test";

import { listSequences, PrprojError, rewriteMulticam, type MulticamCut } from "../src/core/prproj.ts";
import { END, project, SEQ_COPY, SEQ_MAIN } from "./project-fixture.ts";
import { mulberry32 } from "./synth.ts";

const THIRD = END / 3n;
const CUTS: MulticamCut[] = [
  { start: 0n, end: THIRD, angle: 0 },
  { start: THIRD, end: 2n * THIRD, angle: 1 },
  { start: 2n * THIRD, end: END, angle: 2 },
];
const TARGET = { start: 0n, end: END, sequenceId: SEQ_MAIN };

const all = (text: string, pattern: RegExp) => [...text.matchAll(pattern)].map((m) => m[1]);

function blockOf(xml: string, tag: string, id: string): string {
  const match = new RegExp(`<${tag}\\b[^>]*ObjectID="${id}"[\\s\\S]*?</${tag}>`).exec(xml);
  assert.ok(match, `${tag} ${id} is missing`);
  return match[0];
}

test("replaces the multicam clip with one clip per cut", () => {
  const input = project();
  const { xml, pieces, replaced } = rewriteMulticam(input, TARGET, CUTS, mulberry32(7));
  assert.equal(pieces, 3);
  assert.deepEqual(replaced, { trackItem: "158", subClip: "186", videoClip: "215", chain: "185" });

  // The originals are gone, nothing dangles.
  for (const id of ["158", "185", "186", "215"]) assert.ok(!xml.includes(`ObjectID="${id}"`), `object ${id} survived`);
  const defined = new Set(all(xml, /\bObjectID="(\d+)"/g));
  for (const ref of all(xml, /\bObjectRef="(\d+)"/g)) {
    if (ref !== "900") assert.ok(defined.has(ref), `reference to missing object ${ref}`);
  }
  assert.equal(defined.size, all(xml, /\bObjectID="(\d+)"/g).length, "object ids must be unique");

  // The track lists the three pieces, then the untouched clip, renumbered.
  const track = /<VideoClipTrack ObjectUID="track-27"[\s\S]*?<\/VideoClipTrack>/.exec(xml)![0];
  const entries = [...track.matchAll(/<TrackItem Index="(\d+)" ObjectRef="(\d+)"\/>/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(entries.map((e) => e[0]), ["0", "1", "2", "3"]);
  assert.equal(entries[3][1], "300");

  const sourceRanges: string[][] = [];
  entries.slice(0, 3).forEach(([, itemId], i) => {
    const item = blockOf(xml, "VideoClipTrackItem", itemId);
    assert.equal(/<Start>(\d+)<\/Start>/.exec(item)![1], String(CUTS[i].start));
    assert.equal(/<End>(\d+)<\/End>/.exec(item)![1], String(CUTS[i].end));
    assert.ok(item.includes("<FrameRect>0,0,3840,2160</FrameRect>"));

    const sub = blockOf(xml, "SubClip", /<SubClip ObjectRef="(\d+)"\/>/.exec(item)![1]);
    assert.ok(sub.includes("<Name>Nested Sequence 01</Name>"));
    assert.ok(sub.includes('<MasterClip ObjectURef="31452192-4d73-4159-b2e0-ab94da0775e0"/>'));

    const video = blockOf(xml, "VideoClip", /<Clip ObjectRef="(\d+)"\/>/.exec(sub)![1]);
    assert.equal(/<SelectedTrackIndex>(\d+)</.exec(video)![1], String(CUTS[i].angle));
    assert.ok(video.includes("<IsMulticam>true</IsMulticam>"));
    assert.ok(video.includes('<Source ObjectRef="53"/>'), "the source stays shared");
    sourceRanges.push([/<InPoint>(\d+)</.exec(video)![1], /<OutPoint>(\d+)</.exec(video)![1], /<ClipID>([^<]+)</.exec(video)![1]]);

    blockOf(xml, "VideoComponentChain", /<Components ObjectRef="(\d+)"\/>/.exec(item)![1]);
  });
  assert.deepEqual(sourceRanges.map((r) => [r[0], r[1]]), CUTS.map((c) => [String(c.start), String(c.end)]));
  assert.equal(new Set(sourceRanges.map((r) => r[2])).size, 3, "every piece needs its own clip id");
  for (const [, , clipId] of sourceRanges) assert.match(clipId, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);

  // The link to the audio follows the first piece; everything else is untouched.
  const link = /<Link ObjectID="400"[\s\S]*?<\/Link>/.exec(xml)![0];
  assert.ok(link.includes(`<TrackItem Index="0" ObjectRef="${entries[0][1]}"/>`));
  assert.ok(link.includes('<TrackItem Index="1" ObjectRef="900"/>'));
  assert.equal(blockOf(xml, "VideoClipTrackItem", "300"), blockOf(input, "VideoClipTrackItem", "300"));
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8" ?>\n<PremiereData Version="3">'));
  assert.ok(xml.endsWith("</PremiereData>\n"));
});

test("a clip that does not start at zero keeps its source offset", () => {
  // Timeline 100..400, showing the nested sequence from 50.
  let input = project().replace("<Start>0</Start>", "<Start>100</Start>").replace(`<End>${END}</End>`, "<End>400</End>");
  input = input.replace("<InPoint>0</InPoint>\n\t\t\t<OutPoint>" + END, "<InPoint>50</InPoint>\n\t\t\t<OutPoint>350");
  const cuts = [{ start: 100n, end: 220n, angle: 1 }, { start: 220n, end: 400n, angle: 0 }];
  const { xml } = rewriteMulticam(input, { start: 100n, end: 400n }, cuts);
  const points = [...xml.matchAll(/<InPoint>(\d+)<\/InPoint>\s*<OutPoint>(\d+)<\/OutPoint>\s*<IsMulticam>/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(points, [["50", "170"], ["170", "350"]]);
});

test("tells identical clips in different sequences apart", () => {
  const input = project({ withCopy: true });
  assert.deepEqual(listSequences(input), [{ id: SEQ_MAIN, name: "Podcast" }, { id: SEQ_COPY, name: "Podcast copy" }]);

  const copy = rewriteMulticam(input, { ...TARGET, sequenceId: SEQ_COPY.toUpperCase() }, CUTS);
  assert.equal(copy.replaced.trackItem, "658");
  assert.ok(copy.xml.includes('ObjectID="158"'), "the clip in the other sequence must stay");

  assert.throws(() => rewriteMulticam(input, { start: 0n, end: END }, CUTS), /2 identical multicam clips/);
  assert.throws(() => rewriteMulticam(input, { ...TARGET, sequenceId: "no-such-sequence" }, CUTS), /not in the open sequence/);
});

test("effects on the multicam clip are copied for every piece", () => {
  const { xml } = rewriteMulticam(project({ withEffect: true }), TARGET, CUTS);
  const filters = all(xml, /<VideoFilterComponent ObjectID="(\d+)"/g);
  const params = all(xml, /<VideoComponentParam ObjectID="(\d+)"/g);
  assert.equal(filters.length, 3);
  assert.equal(params.length, 3);
  assert.ok(!filters.includes("685") && !params.includes("686"));
  // Each chain points at its own filter, each filter at its own parameter.
  const chainRefs = all(xml, /<Component Index="0" ObjectRef="(\d+)"\/>/g);
  assert.deepEqual([...chainRefs].sort(), [...filters].sort());
  assert.deepEqual(all(xml, /<Param Index="0" ObjectRef="(\d+)"\/>/g).sort(), [...params].sort());
  assert.equal(all(xml, /<CurrentValue>(77\.)</g).length, 3);
});

test("handles a start time that Premiere left out because it is zero", () => {
  const { xml } = rewriteMulticam(project({ omitZeroStart: true }), TARGET, CUTS);
  assert.deepEqual(all(xml, /<Start>(\d+)<\/Start>/g).slice(0, 3), CUTS.map((c) => String(c.start)));
});

test("works with Windows line endings", () => {
  const { xml } = rewriteMulticam(project().replace(/\n/g, "\r\n"), TARGET, CUTS);
  assert.equal(all(xml, /<SelectedTrackIndex>(\d)</g).join(""), "012");
  assert.ok(!/[^\r]\n/.test(xml), "line endings must stay consistent");
});

test("refuses instead of writing a broken project", () => {
  const input = project();
  const expectError = (run: () => unknown, pattern: RegExp) =>
    assert.throws(run, (error: unknown) => error instanceof PrprojError && pattern.test(error.message));

  expectError(() => rewriteMulticam(input, TARGET, []), /no cuts/);
  expectError(() => rewriteMulticam(input, TARGET, CUTS.slice(0, 2)), /do not cover/);
  expectError(() => rewriteMulticam(input, TARGET, [CUTS[0], { ...CUTS[1], start: THIRD + 1n }, CUTS[2]]), /gap before cut 2/);
  expectError(() => rewriteMulticam(input, { start: 5n, end: END }, [{ start: 5n, end: END, angle: 0 }]), /was not found/);
  expectError(() => rewriteMulticam("<xml/>", TARGET, CUTS), /does not look like a Premiere project/);
  // An ordinary (not multicam) clip is never touched; the message says how to make it one.
  expectError(() => rewriteMulticam(input, { start: END, end: END + 1000n }, [{ start: END, end: END + 1000n, angle: 0 }]), /Multi-Camera > Enable/);
  // A reference to an object that does not exist.
  expectError(() => rewriteMulticam(input.replace('<Components ObjectRef="185"/>', '<Components ObjectRef="4242"/>'), TARGET, CUTS), /object 4242 is referenced but missing/);
  // A file without line structure cannot be indexed safely.
  expectError(() => rewriteMulticam(input.replace(/\n\t*/g, ""), TARGET, CUTS), /not on lines of their own/);
});

/** Every reference resolves, every project object has its own id. */
function assertIntact(xml: string, known: string[] = ["900"]): void {
  const topLevel = all(xml, /\n[ \t]{1,2}<[A-Za-z.]+ ObjectID="(\d+)"/g);
  assert.equal(new Set(topLevel).size, topLevel.length, "object ids must be unique");
  const defined = new Set(all(xml, /\bObjectID="(\d+)"/g));
  for (const ref of all(xml, /\bObjectRef="(\d+)"/g)) assert.ok(defined.has(ref) || known.includes(ref), `reference to missing object ${ref}`);
}

test("objects nested inside other objects have their own numbering and are left alone", () => {
  // Real projects: the project's view settings contain nested objects whose ids
  // repeat those of real project objects. They come first in the file.
  const viewState = `
	<Project ObjectID="1" ClassID="62ad66dd-0dcd-42da-a660-6d8fbde94876" Version="46">
		<ProjectViewStates Version="1">
			<ProjectViewState Version="1" Index="0">
				<First>da5b8243-348a-4c5c-806a-98c4aa354156</First>
				<Second ObjectRef="158"/>
			</ProjectViewState>
		</ProjectViewStates>
		<StringColumn ObjectID="158" ClassID="x" Version="1">
			<Columns.List ObjectRef="185"/>
		</StringColumn>
		<EditTextColumn ObjectID="185" ClassID="x" Version="1">
			<Name>Not a component chain</Name>
		</EditTextColumn>
		<TimecodeColumn ObjectID="215" ClassID="x" Version="1"/>
	</Project>`;
  const input = project().replace('<PremiereData Version="3">', `<PremiereData Version="3">${viewState}`);
  const { xml } = rewriteMulticam(input, TARGET, CUTS);

  const before = /<Project ObjectID="1"[\s\S]*?\n\t<\/Project>/.exec(input)![0];
  assert.ok(xml.includes(before), "the nested objects must not change");
  assert.equal(all(xml, /<VideoComponentChain ObjectID="(\d+)"/g).length, 4, "three copies of the real chain plus the other clip's");
  assert.equal(all(xml, /<EditTextColumn ObjectID="(\d+)"/g).length, 1);
  assert.equal(all(xml, /<SelectedTrackIndex>(\d)</g).join(""), "012");
  assertIntact(xml);
});

test("works with files that another program re-indented", () => {
  // .NET's XML writer: two spaces, a space before "/>", a byte order mark.
  const input = "\uFEFF" + project({ withEffect: true }).replace(/\t/g, "  ").replace(/"\/>/g, '" />');
  const { xml } = rewriteMulticam(input, TARGET, CUTS);
  assert.equal(all(xml, /<SelectedTrackIndex>(\d)</g).join(""), "012");
  assert.deepEqual(all(xml, /<TrackItem Index="(\d+)" ObjectRef="\d+" \/>/g).slice(0, 4), ["0", "1", "2", "3"]);
  assert.equal(all(xml, /<VideoFilterComponent ObjectID="(\d+)"/g).length, 3);
  assert.ok(!xml.includes("\t"), "the indentation style must stay");
  assertIntact(xml);
});

test("keeps an original that something else still uses", () => {
  const shared = `
	<Marker ObjectID="777" ClassID="x" Version="1">
		<Target ObjectRef="186"/>
	</Marker>
</PremiereData>`;
  const { xml } = rewriteMulticam(project().replace("\n</PremiereData>", shared), TARGET, CUTS);
  // The sub clip is still referenced, so it and the clip it points at stay.
  assert.ok(xml.includes('<SubClip ObjectID="186"') && xml.includes('<VideoClip ObjectID="215"'));
  assert.ok(!xml.includes('ObjectID="158"') && !xml.includes('ObjectID="185"'));
  assertIntact(xml);
});

test("can switch multi-camera on for a plain nested sequence, when asked to", () => {
  // The clip in the second sequence is a nest of the same source, without the multicam flag.
  const input = project({ withCopy: true }).replace(
    /(<VideoClip ObjectID="715"[\s\S]*?)\n\t\t\t<IsMulticam>true<\/IsMulticam>\n\t\t\t<SelectedTrackIndex>0<\/SelectedTrackIndex>/,
    "$1",
  );
  const target = { ...TARGET, sequenceId: SEQ_COPY };
  // Without the option only the real multicam clip of the other sequence is a candidate.
  assert.equal(rewriteMulticam(input, { start: 0n, end: END }, CUTS).replaced.trackItem, "158");

  const onlyNest = input.replace(/\n\t\t\t<IsMulticam>true<\/IsMulticam>\n\t\t\t<SelectedTrackIndex>0<\/SelectedTrackIndex>/, "");
  assert.throws(() => rewriteMulticam(onlyNest, target, CUTS), /Multi-Camera > Enable/);
  const { xml, replaced } = rewriteMulticam(onlyNest, { ...target, enableMulticam: true }, CUTS);
  assert.equal(replaced.trackItem, "658");
  const clips = [...xml.matchAll(/<OutPoint>\d+<\/OutPoint>\n\t\t\t<IsMulticam>true<\/IsMulticam>\n\t\t\t<SelectedTrackIndex>(\d)<\/SelectedTrackIndex>\n\t\t<\/Clip>/g)].map((m) => m[1]);
  assert.deepEqual(clips, ["0", "1", "2"]);
  // An ordinary media clip is never turned into a multicam clip.
  const withMedia = onlyNest
    .replace(/(<VideoClip ObjectID="303"[\s\S]*?)<Source ObjectRef="53"\/>/, '$1<Source ObjectRef="54"/>')
    .replace("\n</PremiereData>", '\n\t<VideoMediaSource ObjectID="54" ClassID="x" Version="1"/>\n</PremiereData>');
  assert.throws(() => rewriteMulticam(withMedia, { start: END, end: END + 1000n, enableMulticam: true }, [{ start: END, end: END + 1000n, angle: 0 }]), /Multi-Camera > Enable/);
});
