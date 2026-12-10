# SpaceMatch — শুরু থেকে শেষ পর্যন্ত বাংলা গাইড

এই ফাইলটি আগে পড়বে। সব কাজ Windows + VS Code ধরে লেখা হয়েছে।

## ১) আগে কী কী লাগবে

- Node.js 20 বা নতুন
- Python 3.10 বা নতুন (3.11 ভালো)
- Docker Desktop (PostgreSQL চালানোর জন্য) অথবা নিজের PostgreSQL server
- VS Code
- Git এবং GitHub account

## ২) Project folder VS Code-এ খোলা

1. `SpaceMatch_FullStack.zip` extract করো।
2. Extract করা `SpaceMatch` folder-এ ঢুকো।
3. VS Code খুলে **File → Open Folder** দিয়ে `SpaceMatch` folder select করো।
4. Explorer-এ `frontend`, `backend`, `ai-service`—এই তিনটি folder দেখতে পাবে।

## ৩) Environment file তৈরি

VS Code terminal-এ project root থেকে চালাও:

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

তারপর `backend/.env` খুলে `JWT_SECRET`-এর value নিজের মতো লম্বা random secret দিয়ে বদলাও। উদাহরণস্বরূপ PowerShell-এ secret তৈরি করতে পারো:

```powershell
[Convert]::ToBase64String((1..48 | ForEach-Object { Get-Random -Maximum 256 }))
```

এই secret `backend/.env`-এ বসাবে। `.env` কখনো GitHub-এ push করবে না।

## ৪) PostgreSQL database চালু

Docker Desktop চালু করে project root terminal-এ:

```powershell
docker compose up -d postgres
```

এতে `spacematch` নামে PostgreSQL database তৈরি হবে। Docker ব্যবহার না করলে নিজের PostgreSQL connection string `backend/.env`-এর `DATABASE_URL`-এ বসাতে হবে।

## ৫) Backend চালু — Terminal 1

```powershell
cd backend
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

সফল হলে terminal-এ `SpaceMatch API running at http://localhost:5000` দেখাবে। Browser-এ `http://localhost:5000/api/health` খুলে health status দেখো।

কোনো error হলে প্রথমে নিশ্চিত করো Docker/PostgreSQL চলছে এবং `backend/.env`-এর `DATABASE_URL` সঠিক।

## ৬) AI recommendation service চালু — Terminal 2

আলাদা terminal খুলে project root-এ ফিরে:

```powershell
cd ai-service
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Browser-এ `http://localhost:8000/health` খুলে দেখো। Interactive API docs: `http://localhost:8000/docs`।

PowerShell virtual environment activate করতে বাধা দিলে একই terminal-এ চালাও:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```

তারপর আবার `uvicorn` চালাও।

## ৭) Frontend চালু — Terminal 3

আরেকটি terminal খুলে project root-এ ফিরে:

```powershell
cd frontend
npm install
npm run dev
```

Terminal-এ Vite যে URL দেখাবে, সাধারণত `http://localhost:5173`, browser-এ সেটি খুলো।

এখন তিনটি service-ই চালু থাকা উচিত: PostgreSQL, Node backend, Python AI service, এবং React frontend।

## ৮) Demo login

সব demo account-এর password: `SpaceMatch@123`

| Role | Email | কী দেখাবে |
|---|---|---|
| Renter | `renter@spacematch.demo` | Search, AI recommendation, compare, booking request |
| Owner | `owner@spacematch.demo` | Listing add/edit/delete, availability, booking accept/reject |
| Admin | `admin@spacematch.demo` | Listing approve/reject, users, reports, booking monitor |

### Sir-কে live demo দেখানোর সঠিক order

1. প্রথমে Renter account দিয়ে login করো। Uttara, Food Stall, budget 15000, Electricity দিয়ে `Find my best match` চাপো। Ranked result এবং match score দেখাও। দুইটি space compare করো। একটি space খুলে booking request পাঠাও।
2. Logout করে Owner account-এ login করো। `Owner studio → Booking requests`-এ renter-এর request দেখাও। Accept করো। তারপর দেখাও যে ওই space আর public search-এ available থাকবে না।
3. Owner account থেকেই নতুন listing তৈরি করো। Listing status `Pending` হবে।
4. Logout করে Admin account-এ login করো। `Administration → Listing review → Pending` থেকে listing approve করো।
5. আবার Explore-এ গিয়ে approved listing দেখাও। Admin panel-এ Users, Reports ও Bookings tab-ও দেখাও।

## ৯) তোমার আগের GitHub project-এ কীভাবে বসাবে

তোমার GitHub repository URL এখনো দেওয়া হয়নি, তাই আমি remote repository-তে সরাসরি push করিনি। আগে ZIP project local-এ ঠিকমতো চালিয়ে নাও। তারপর:

### যদি repository আগে থেকেই তোমার PC-তে clone করা থাকে

1. Repository folder-এ ঢুকে VS Code terminal খোলো।
2. আগে current changes check করো:

```powershell
git status
git remote -v
```

3. নতুন branch তৈরি করো:

```powershell
git switch -c feature/fullstack-spacematch
```

4. ZIP extract করা `SpaceMatch` folder-এর ভেতরের `frontend`, `backend`, `ai-service`, `docker-compose.yml`, `.gitignore`, `README.md`, `START_HERE_BN.md` এবং `.env.example`—সব repository root-এ copy করো। Existing repository-র `.git` folder কখনো delete বা replace করবে না। `.env` এবং `node_modules` copy করবে না।
5. তারপর:

```powershell
git status
git add .
git commit -m "Build full-stack SpaceMatch marketplace"
git push -u origin feature/fullstack-spacematch
```

6. GitHub-এ গিয়ে Pull Request তৈরি করো। Sir যদি সরাসরি main branch-এ push করতে বলেন, তাহলে আগে তাঁর নির্দেশনা অনুযায়ী branch policy নিশ্চিত করো।

### যদি repository শুধু GitHub-এ থাকে, PC-তে clone করা না থাকে

GitHub repository page থেকে HTTPS URL copy করো, তারপর:

```powershell
git clone YOUR_REPOSITORY_URL
cd YOUR_REPOSITORY_FOLDER
git switch -c feature/fullstack-spacematch
```

এরপর উপরের মতো generated project-এর files repository root-এ copy করে `git add`, `git commit`, `git push` চালাও।

**গুরুত্বপূর্ণ:** `.env`, `node_modules`, `.venv`, database password বা JWT secret কখনো commit করবে না। `.gitignore` এগুলো ignore করার জন্য তৈরি।

## ১০) Sir-এর requirement-এর সঙ্গে feature mapping

| Proposal requirement | Project-এ কোথায় দেখাবে |
|---|---|
| User registration/login/logout | Register, Sign in, Sign out |
| User profile | Profile page |
| Owner/Renter roles | Registration role + protected routes |
| Create listing | Owner studio → Add a space |
| Location, rent, size, facilities | Listing form + listing card/details |
| Image upload | Listing form → Add space photos |
| Availability | Owner studio → Mark available/unavailable |
| Edit/remove listing | Owner studio → Edit/Delete |
| Search/filter | Explore spaces search panel |
| Compare | Listing card → Add to compare |
| AI recommendations | Find my best match |
| Compatibility score | Match percentage + score breakdown |
| Booking request | Space details → Request this space |
| Owner accept/reject | Owner studio → Booking requests |
| Availability update after booking | Accept request → space unavailable |
| Admin user/listing management | Administration dashboard |
| Report inappropriate listing | Space details → Report this listing; Admin → Reports |

## ১১) Final check list

- [ ] PostgreSQL connected
- [ ] Backend health endpoint works
- [ ] AI service health endpoint works
- [ ] Frontend opens without console errors
- [ ] Renter login and registration work
- [ ] Owner login and listing CRUD work
- [ ] Image upload works
- [ ] Admin approval works
- [ ] Search and filters work
- [ ] Recommendation ranking works
- [ ] Compare works
- [ ] Booking request and owner response work
- [ ] Accepted booking hides space from public results
- [ ] Renter cancellation restores availability
- [ ] Reports appear in admin panel
- [ ] Git secret files are not staged
- [ ] GitHub branch pushed successfully

## ১২) Repository link দিলে আমি কী করব

তোমার GitHub repository URL পাঠালে আমি existing project-এর folder structure, current branch, old files এবং commit history দেখে বলব কোন ফাইল replace করতে হবে, কোনগুলো রাখতে হবে, এবং exact Git commands কী হবে। Credentials বা password পাঠানোর দরকার নেই।
