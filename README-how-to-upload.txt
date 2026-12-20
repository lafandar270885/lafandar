THE LAFANDAR WEBSITE: HOW TO PUT IT ONLINE
==========================================

This folder is the complete website. It is a plain static website (HTML, pictures,
JavaScript). No server, PHP or Node is needed. It needs a free Firebase project
for the database (orders, visitor report, owner dashboard).

-----------------------------------------------------------------
STEP 1. FIREBASE (database and owner sign-in), about 10 minutes
-----------------------------------------------------------------
1. Go to https://console.firebase.google.com and create a project (e.g. "lafandar").
   Google Analytics: ON.
2. Project overview > Add app > Web (</>). Name it "store". Do NOT tick Firebase Hosting.
   Copy the firebaseConfig it shows.
3. Open the file  firebase-config.js  in this folder and replace
       window.LF_FIREBASE = null;
   with
       window.LF_FIREBASE = { apiKey: "...", authDomain: "...", projectId: "...",
         storageBucket: "...", messagingSenderId: "...", appId: "...", measurementId: "..." };
   (paste the values from step 2).
4. Build > Firestore Database > Create database. Location: asia-south1 (Mumbai).
   Start in production mode.
5. Firestore > Rules tab: delete everything, paste the whole content of the file
   firestore.rules  from this folder, and click Publish.
6. Build > Authentication > Get started > Sign-in method > Google > Enable > Save.
7. Authentication > Settings > Authorized domains > Add domain:
   add  thelafandar.in  and  www.thelafandar.in

-----------------------------------------------------------------
STEP 2. UPLOAD
-----------------------------------------------------------------
Upload EVERYTHING in this folder to the website's root folder (e.g. public_html),
keeping the sub-folders "fb" and "pin" as they are. index.html must be at the top level.
Works on any normal hosting: Hostinger, GoDaddy, Netlify, Vercel, GitHub Pages,
Firebase Hosting, Cloudflare Pages. The site must open over https.

-----------------------------------------------------------------
STEP 3. OWNER SIGN-IN (VERY IMPORTANT, do it right after upload)
-----------------------------------------------------------------
The FIRST Google account that signs in to the dashboard becomes the store owner
for ever. So the person uploading should NOT sign in.
The store owner opens   https://thelafandar.in/#dashboard
taps "Sign in with Google" with their own Google account. The shop's products,
settings and prices are then copied into the database automatically, and the
dashboard opens on the Visitors report.

-----------------------------------------------------------------
GOOD TO KNOW
-----------------------------------------------------------------
- This website is set up for the address https://thelafandar.in . It replaces the
  current website there: remove or back up the old files first, then upload these.
- If Firebase is not set up, the shop still works and orders still go to WhatsApp,
  but nothing is saved and the dashboard stays locked.
- Orders: WhatsApp +91 97859 60871.
