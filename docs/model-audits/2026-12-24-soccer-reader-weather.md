# Soccer reader weather: verified fixture venues

Starting base: `03fe9502d4615390f322bbb8d72e4e6c46b9ca6b`.
Branch: `codex/soccer-reader-weather-20261224`.

## Scope declared before implementation

Extend the existing read-only current-weather reader sidecar to EPL and UCL.
Use the existing BALLDONTLIE match feed and OpenWeather subscription. No new
subscription, geocoding, model input, forecast writer, lock writer, cron, grade,
price, probability or projection change. Original locked DTOs and captured
evidence retain literal precedence. Weather remains a separate live context card.

Current model releases remain EPL goals R24 / grade V29 and UCL retained-ability
R24 with its existing calibration export. The model releases, pipelines and
sport-scoped prediction leases are unchanged. Only the reader-weather release
advances to `reader_current_weather_2026_12_24_r2_verified_soccer_venues`.

## Provider findings

Official EPL V2 and UCL V1 match schemas include venue coordinates:
https://epl.balldontlie.io/ and https://ucl.balldontlie.io/ . Actual current
responses match all ten published EPL fixtures and all eighteen UCL fixtures,
but all twenty-eight upcoming coordinate pairs are null. Completed matches
contain explicit coordinates. Cached history covers seven current EPL venues;
one bounded recent-EPL request supplies the remaining three. The first current
UCL page contains historical coordinates for all eighteen upcoming venues.

The reader must verify canonical competition-scoped fixture ID, exact kickoff,
canonical home/away team IDs and actual stadium name against the provider. A
missing coordinate pair may use a completed provider fixture only for that
same named stadium and same home team in that competition/season. Never infer
coordinates from the designated home team alone. Refuse partial/invalid direct
coordinates, conflicting coordinate clusters, ambiguous IDs, partial pagination,
wrong competitions, rescheduled/reversed fixtures and unrelated venue names.
Direct coordinates, where supplied, retain priority. No supplied coordinate is
mathematically reconstructed. Unknown roof status stays explicit in the UI.

## Load and acceptance

One bounded shared metadata cohort per competition/season/30-minute window;
at most eight pages, one four-second total deadline, no per-card source history
requests. Source failures do not affect published predictions or other games.
Reuse the existing stadium weather tape and five-minute visible-reader checks.
Validate all current twenty-eight venues against real provider records, preserve
locked stored-record hashes, prove zero writes and old weather behavior, then
run focused/full safety, build, latest-main integration, protected PR checks,
exact staging and actual deployed desktop/mobile verification. UCL January games
must show the genuine forecast horizon rather than invented January weather.
