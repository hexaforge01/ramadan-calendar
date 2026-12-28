# Hilal

[Open the live Ramadan calendar](https://hexaforge01.github.io/ramadan-calendar/)

Hilal counts down to midnight at the start of the first fasting day in Uzbekistan (UTC+5). During Ramadan it counts down to the end of saharlik, then to iftorlik, and then to the next morning. The calendar follows the local date at midnight and lets visitors look ahead or choose another city. All times use Uzbekistan time, wherever the visitor is located.

## Calendar and times

Hilal uses [Islom.uz’s Ramadan table](https://islom.uz/taqvim/hijriy/9) and the same prayer times service that powers it. The end of saharlik is Bomdod (`bomdod`) and iftorlik is Shom (`shom`). The refresh looks up each of the twelve cities in [Islom.uz’s region list](https://new.islom.uz/api/v1/regions) and requests its times by region ID. When the Ramadan table is available, it checks the dates, weekdays and 29–30 day month length and compares Tashkent’s times with the displayed fasting columns. Future Ramadan dates are estimates subject to local moon sighting.

[The GitHub Actions job](https://github.com/hexaforge01/ramadan-calendar/actions/workflows/refresh.yml) checks the timetable every six hours, at 01:17, 07:17, 13:17 and 19:17 UTC, and can also be run manually. It reads Ramadan for the source’s current Hijri year and its following year. The site loads the bundled timetable, checks the latest validated copy on the main branch when opened and every 15 minutes, and stores the last successful result on the device. The displayed check date belongs to that copy. A failed source check leaves the previous table intact.

If the hosted runner cannot open the Ramadan page, it uses the [Muslim Board of Uzbekistan](https://muslim.uz/uz) to align the calendar dates. If both pages are unavailable, it reuses the last verified dates while they still cover an upcoming or current Ramadan. If the region list is unavailable, it uses previously verified city IDs.

Every update requires both times for each city and day from Islom.uz’s `/api/v1/prayer-times/range` endpoint. The job retries temporary network and server errors and publishes only after all cities pass validation. If the service denies the runner access, GitHub Actions reports a warning and keeps the previous check date. A denial with data at least 48 hours old fails the job. The same script can run locally to refresh the timetable when the hosted runner cannot reach the source.

The saharlik intention follows the [Muslim Board of Uzbekistan](https://muslim.uz/ru/e/post/45889--15933). The iftorlik dua “Allāhumma laka ṣumtu” follows [Islom.uz](https://islom.uz/maqola/16208). The interface and prayer meanings are available in Uzbek (Latin), Russian, and English.

## Run locally

Serve the repository root with `python3 -m http.server 8000` and open `http://localhost:8000`. To refresh the table locally, run `npm ci`, `npx playwright install --only-shell chromium`, then `node scripts/sync.mjs`.

GitHub Pages serves the root of the main branch. DM Sans and Instrument Serif are bundled under the SIL Open Font License in the assets directory.
