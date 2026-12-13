# Hilal

[Open the live Ramadan calendar](https://hexaforge01.github.io/ramadan-calendar/)

Hilal counts down to midnight at the start of the first fasting day in Uzbekistan (UTC+5). During Ramadan it counts down to the end of saharlik, then to iftorlik, and then to the next morning. The calendar follows the local date at midnight and lets visitors look ahead or choose another city. All times use Uzbekistan time, wherever the visitor is located.

## Calendar and times

The dates and both fasting times come from [Islom.uz’s published Ramadan table](https://islom.uz/taqvim/hijriy/9). Each refresh reads the table for twelve cities and verifies the dates, weekdays, 29–30 day length, named fasting-time columns and times before replacing the saved data. Future dates are expected dates and follow local moon sighting.

[The GitHub Actions job](https://github.com/hexaforge01/ramadan-calendar/actions/workflows/refresh.yml) checks the timetable every six hours, at 01:17, 07:17, 13:17 and 19:17 UTC, and can also be run manually. It reads Ramadan for the source’s current Hijri year and its following year. The site loads the bundled timetable, checks the latest validated copy on the main branch when opened and every 15 minutes, and stores the last successful result on the device. The displayed check date belongs to that copy. A failed source check leaves the previous table intact.

The saharlik intention follows the [Muslim Board of Uzbekistan](https://muslim.uz/ru/e/post/45889--15933). The supplication after breaking the fast is from [Sunan Abi Dawud 2357](https://sunnah.com/abudawud:2357).

## Run locally

Serve the repository root with `python3 -m http.server 8000` and open `http://localhost:8000`. To refresh the table locally, run `npm ci`, `npx playwright install --only-shell chromium`, then `node scripts/sync.mjs`.

GitHub Pages serves the root of the main branch. The artwork was created for Hilal with the built-in image generator. DM Sans and Instrument Serif are bundled under the SIL Open Font License in the assets directory.
