/** A miniature Premiere project file for tests. */

export const SEQ_MAIN = "11111111-aaaa-4aaa-8aaa-000000000001";
export const SEQ_COPY = "11111111-aaaa-4aaa-8aaa-000000000002";
const DEFAULT_END = 151891407360000n;
export const END = DEFAULT_END;

/**
 * A miniature project in the shape Premiere writes: the object fragments are
 * taken from a real project (PRProjMulticamCreator/SampleData.xml of the first
 * version of this tool, at the v1.2 tag).
 */
export function project(options: { withCopy?: boolean; withEffect?: boolean; omitZeroStart?: boolean; end?: bigint } = {}): string {
  const END = options.end ?? DEFAULT_END;
  const sequence = (uid: string, name: string, group: number) => `
	<Sequence ObjectUID="${uid}" ClassID="6a15d903-8739-11d5-af2d-9b7855ad8974" Version="11">
		<TrackGroups Version="1">
			<TrackGroup Version="1" Index="0">
				<First>228cda18-3625-4d2d-951e-348879e4ed93</First>
				<Second ObjectRef="${group}"/>
			</TrackGroup>
		</TrackGroups>
		<Name>${name}</Name>
	</Sequence>
	<VideoTrackGroup ObjectID="${group}" ClassID="9e9abf7a-0918-4dc4-9a8a-2e0fcd4d4a2a" Version="10">
		<TrackGroup Version="1">
			<Tracks Version="1">
				<Track Index="0" ObjectURef="track-${group}"/>
			</Tracks>
		</TrackGroup>
	</VideoTrackGroup>`;

  const track = (group: number, items: number[]) => `
	<VideoClipTrack ObjectUID="track-${group}" ClassID="f68dcd81-8805-11d5-af2d-9bfa89e5a3a3" Version="1">
		<ClipTrack Version="2">
			<ClipItems Version="3">
				<TrackItems Version="1">
${items.map((id, i) => `					<TrackItem Index="${i}" ObjectRef="${id}"/>`).join("\n")}
				</TrackItems>
				<MediaType>228cda18-3625-4d2d-951e-348879e4ed93</MediaType>
				<Index>0</Index>
			</ClipItems>
		</ClipTrack>
	</VideoClipTrack>`;

  const clip = (item: number, chain: number, sub: number, video: number, multicam: boolean, start: bigint, end: bigint) => `
	<VideoClipTrackItem ObjectID="${item}" ClassID="368b0406-29e3-4923-9fcd-094fbf9a1089" Version="6">
		<ClipTrackItem Version="8">
			<ComponentOwner Version="1">
				<Components ObjectRef="${chain}"/>
			</ComponentOwner>
			<TrackItem Version="3">${options.omitZeroStart && start === 0n ? "" : `
				<Start>${start}</Start>`}
				<End>${end}</End>
			</TrackItem>
			<SubClip ObjectRef="${sub}"/>
		</ClipTrackItem>
		<FrameRect>0,0,3840,2160</FrameRect>
	</VideoClipTrackItem>
	<VideoComponentChain ObjectID="${chain}" ClassID="0970e08a-f58f-4108-b29a-1a717b8e12e2" Version="3">
		<ComponentChain Version="3">${options.withEffect && multicam ? `
			<Components Version="1">
				<Component Index="0" ObjectRef="${chain + 500}"/>
			</Components>` : ""}
		</ComponentChain>
		<DefaultMotion>true</DefaultMotion>
	</VideoComponentChain>${options.withEffect && multicam ? `
	<VideoFilterComponent ObjectID="${chain + 500}" ClassID="d10da199-beea-4dd1-b941-ed3a78766d50" Version="9">
		<Component Version="6">
			<Params Version="1">
				<Param Index="0" ObjectRef="${chain + 501}"/>
			</Params>
		</Component>
	</VideoFilterComponent>
	<VideoComponentParam ObjectID="${chain + 501}" ClassID="fe47129e-6c94-4fc0-95d5-c056a517aaf3" Version="10">
		<CurrentValue>77.</CurrentValue>
	</VideoComponentParam>` : ""}
	<SubClip ObjectID="${sub}" ClassID="e0c58dc9-dbdd-4166-aef7-5db7e3f22e84" Version="5">
		<Clip ObjectRef="${video}"/>
		<MasterClip ObjectURef="31452192-4d73-4159-b2e0-ab94da0775e0"/>
		<Name>Nested Sequence 01</Name>
	</SubClip>
	<VideoClip ObjectID="${video}" ClassID="9308dbef-2440-4acb-9ab2-953b9a4e82ec" Version="11">
		<Clip Version="18">
			<Source ObjectRef="53"/>
			<ClipID>59b71ee6-314b-498a-9a8a-56339adf8ce2</ClipID>
			<InPoint>0</InPoint>
			<OutPoint>${end - start}</OutPoint>${multicam ? `
			<IsMulticam>true</IsMulticam>
			<SelectedTrackIndex>0</SelectedTrackIndex>` : ""}
		</Clip>
	</VideoClip>`;

  return `<?xml version="1.0" encoding="UTF-8" ?>
<PremiereData Version="3">
	<VideoSequenceSource ObjectID="53" ClassID="x" Version="1"/>${sequence(SEQ_MAIN, "Podcast", 27)}${track(27, [158, 300])}
	${clip(158, 185, 186, 215, true, 0n, END).trim()}
	${clip(300, 301, 302, 303, false, END, END + 1000n).trim()}
	<Link ObjectID="400" ClassID="x" Version="1">
		<TrackItems Version="1">
			<TrackItem Index="0" ObjectRef="158"/>
			<TrackItem Index="1" ObjectRef="900"/>
		</TrackItems>
	</Link>${options.withCopy ? `${sequence(SEQ_COPY, "Podcast copy", 28)}${track(28, [658])}
	${clip(658, 685, 686, 715, true, 0n, END).trim()}` : ""}
</PremiereData>
`;
}
