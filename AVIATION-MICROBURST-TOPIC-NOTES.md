# StratoCrux Aviation / Microbursts & Wind Shear

New topic page: `aviation/microbursts.html`

## Included changes
- New original lesson page using the existing StratoCrux Aviation theme and theme toggle.
- Embedded user-supplied StratoCrux Microburst video at `aviation/assets/videos/microburst-windshear.mp4`.
- Original SVG diagrams for microburst formation, the headwind/downdraft/tailwind sequence, and wet/dry microbursts.
- Interactive three-stage wind-shear explorer and three-question knowledge check.
- Delta Air Lines Flight 191 case study and selected airport detection milestones.
- Homepage navigation link and a new featured topic card.
- Numbered references to FAA AIM, NTSB, FAA TDWR and NWS sources.

## Technical accuracy notes
- FAA AIM 7-1-24 describes the microburst encounter as a headwind (performance increasing) followed by a downdraft and tailwind (both performance decreasing).
- The page distinguishes the typically sub-1-mile descending downdraft core from the outflow that may extend to approximately 2.5 miles in diameter.
- Values such as 6,000 ft/min and 15 minutes are clearly presented as FAA-described upper-end/typical characteristics, not guaranteed values for every microburst.
- The Delta Flight 191 summary follows the NTSB investigation page and avoids treating the video's simplified speed plot as the official flight-data record.
- The page explicitly states that pitch targets, thrust settings and configuration guidance are aircraft/operator specific. It is not an operational escape checklist.
- The LLWAS/TDWR/WSP/ITWS descriptions are scoped to the U.S. FAA system. The page notes that other countries may use different equipment and procedures.

## Deployment note
The supplied MP4 is 23,335,983 bytes (about 22.25 MiB), below Cloudflare Pages' current 25 MiB per-file asset limit. The page uses `preload="metadata"` so the full video is not eagerly downloaded merely because the page loads.

## Key paths
- `aviation/index.html`
- `aviation/aviation-home.css`
- `aviation/microbursts.html`
- `aviation/microbursts.css`
- `aviation/microbursts.js`
- `aviation/assets/images/microburst-video-poster.jpg`
- `aviation/assets/videos/microburst-windshear.mp4`
