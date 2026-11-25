# SpaceMatch — Interactive Prototype

## Run on Windows
1. Download and extract `SpaceMatch_Demo.zip`.
2. Open the extracted `SpaceMatch_Demo` folder.
3. Double-click `index.html` to open it in Chrome or Edge.

No npm install or server is required for this first demo.

## Included interactions
- Browse sample commercial spaces.
- Filter by location, business type, maximum rent, size and facilities.
- Rank available listings with a transparent weighted compatibility score.
- Open a listing's details.
- Send a demo booking request and view it under My bookings.
- Add a demo listing from Owner dashboard.
- Demo changes are saved in localStorage in the current browser.

## Important limitations
- Listings are sample data, not verified real rental listings.
- Recommendation is a weighted scoring prototype, not a trained ML model.
- Data is stored only in the current browser/device.
- No real authentication, server, shared database, image upload or owner approval workflow yet.

## Planned full-stack build
This prototype validates the user flow before implementing:
- React + Tailwind CSS frontend
- Node.js + Express backend
- PostgreSQL database
- Python + FastAPI recommendation service
- Git + GitHub collaboration
