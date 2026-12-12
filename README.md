# Tallinn Tram

A single-player browser game following T3 from Tondi to Kadriorg. It uses Three.js with WebGL 2. All graphics, fonts and route data are packaged with the app. Progress stays in local browser storage. Drive settings let you choose Estonian, English, bilingual or silent announcements. The clips are packaged with the game.

Use Node.js 22 or later. Run `npm ci`, `npm test` and `npm run build`, then serve `dist` with a static web server. The simulation checks include all 11 stops, partial shifts, braking, overrun recovery, route continuity and mesh validation.

## Driving

Press Space to open the doors. Wait until the departure prompt and press Space to close them. During boarding, Space queues or cancels a request to close when clear. Hold W for power or S for braking. N selects neutral and B selects B8. Use C to change the view, H for the bell, R for the map and Esc or P to pause. The map on the title screen lets you choose a starting point. Automatic platform braking is enabled by default. Switch it off to use B8 and brake manually. Conductor mode handles driving between stops. The optional Driver challenges setting selects one of two objectives for each leg. There are 20 in total, with 100 bonus points per success.

## Geography and credits

The playable 5,368 m route follows the T3 outbound track as mapped in December 2026. Track alignment was sampled by arc length at 1 m intervals after smoothing. The oncoming service follows the separately mapped return line. Local east and north are metres relative to longitude 24.75 and latitude 59.43. The stored scale is 56,750 metres per degree east and 111,400 metres per degree north. The track arrays include 48 m either side of each service. The measured in-game length runs between the first and last scheduled stop.

The downloadable derived databases in public/tracks.json, public/streets.json, public/street/locations.json, public/street/lanes.json and public/map.json are © OpenStreetMap contributors, available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [attribution and licence](https://www.openstreetmap.org/copyright), [outbound route](https://www.openstreetmap.org/relation/1773625), [return route](https://www.openstreetmap.org/relation/1773765) and [Geofabrik's Estonia extracts](https://download.geofabrik.de/europe/estonia.html). The in-game route map links to these datasets.

The buildings closest to the tracks use the City of Tallinn and Maa- ja Ruumiamet textured 3D buildings. The game loads the converted geometry and photographs in 180 m sections as the tram moves. The terrain comes from the Estonian Land and Spatial Development Board’s 1 m elevation model, smoothed and resampled to a 4 m grid along the route, with a 20 m background grid. Track heights are sampled every metre with separate surface data for the viaduct and the Tondi loop. Local gradient affects acceleration and coasting. See [credits and original datasets](public/credits.txt) for the sources and modifications.

The game approximates background buildings outside the model corridor, platform furniture, foliage, traffic, signalling, passenger counts, timetable and speed limits. The title illustration depicts an imagined view of Tallinn.

Font and Three.js licences are included in the build.

## Street detail

The near and far meshes for each person and road vehicle are paired in public/street/people.bin and public/street/cars.bin. The loader in src/actors.js adds a walking rig and uses one texture atlas per set. Footpaths and business names are map-derived. Street-facing walls in public/street/elevations.json were extracted from the Tallinn city mesh. Added signs, street furniture, window frames and interiors are illustrative. See the in-game credits for model and material sources.
