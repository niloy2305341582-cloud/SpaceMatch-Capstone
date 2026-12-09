# SpaceMatch — Interactive Prototype

## Run on Windows
1. Download and extract `SpaceMatch_Demo.zip`.
2. Open the extracted `SpaceMatch_Demo` folder.
3. Double-click `index.html` to open it in Chrome or Edge.

No npm install or server is required for this first demo.

## Included interactions
- Landing page (first look) with a 3D city, features, how it works and who it's for.
- Separate Log in / Sign up page with renter or space owner role, plus one-click demo accounts.
- "Back to home" from the auth page; browser back/forward works (`#/`, `#/login`, `#/signup`, `#/app`).
- Role-based navigation: renters see My bookings, owners see Owner dashboard.
- Account menu with Home page and Log out.
- Light / dark mode on every screen.
- Browse sample commercial spaces.
- Filter by location, business type, maximum rent, size and facilities.
- Rank available listings with a transparent weighted compatibility score.
- Open a listing's details.
- Booking flow: renters send a request (start date, duration, message), owners Accept or Decline it from the Owner dashboard, and the renter sees the reply in My bookings.
- Accepting a request marks the space as Booked, hides it from search and declines other pending requests for it. Owners can make a booked space available again.
- Renters can cancel a pending request. New replies show a badge on My bookings.
- "Reset demo data" in the account menu restores the sample requests.
- Listing management: owners can edit or delete a listing, pause/resume it, pick facilities with checkboxes and upload up to 3 photos (resized in the browser). Photos show on cards and in a gallery on the details view.
- Demo changes are saved in localStorage in the current browser.

## Important limitations
- Listings are sample data, not verified real rental listings.
- Recommendation is a weighted scoring prototype, not a trained ML model.
- Data is stored only in the current browser/device.
- Accounts are a browser-only demo (stored in localStorage, not secure). No real server authentication, shared database, image upload or owner approval workflow yet.

## Planned full-stack build
This prototype validates the user flow before implementing:
- React + Tailwind CSS frontend
- Node.js + Express backend
- PostgreSQL database
- Python + FastAPI recommendation service
- Git + GitHub collaboration