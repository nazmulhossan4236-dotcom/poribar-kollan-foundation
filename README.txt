পরিবার কল্যাণ ও সমাজসেবা ফাউন্ডেশন — Netlify secure starter

গুরুত্বপূর্ণ:
- এটি আগের HTML-only সাইটের উন্নত সংস্করণ। এতে Netlify Functions + Netlify Blobs ব্যবহার করা হয়েছে।
- Functions চালু করতে শুধু HTML/ZIP Drop করলেই হবে না; Netlify-এর Git-based deployment বা Netlify CLI দিয়ে Functions deploy করতে হবে।
- বর্তমান সাইটের URL বদলাতে হবে না: একই Netlify project-এ Git repository connect করে redeploy করা যাবে।
- Admin password HTML/JavaScript-এ রাখা হয়নি। Netlify Environment variables-এ রাখতে হবে।
- প্রথমবার data store তৈরি হলে Environment variables থেকে admin account seed হবে।

প্রয়োজনীয় Netlify Environment variables:
1. INITIAL_ADMIN_USERNAME = তোমার পছন্দের admin username
2. INITIAL_ADMIN_PASSWORD = নতুন শক্তিশালী admin password (কমপক্ষে ১০ অক্ষর)
3. SESSION_SECRET = অন্তত ৩২ অক্ষরের এলোমেলো গোপন string

নিরাপত্তা:
- আগের চ্যাটে প্রকাশিত পাসওয়ার্ড ব্যবহার কোরো না।
- Environment variables কাউকে পাঠাবে না, স্ক্রিনশটে দেখাবে না।
- মডারেটররা সদস্য ও রক্তদাতার তথ্য পরিচালনা করতে পারে।
- শুধু Admin নোটিশ প্রকাশ, লোগো পরিবর্তন এবং Moderator account তৈরি/মুছতে পারে।
- Public donor list-এ ফোন নম্বর প্রকাশ করা হয় না।

Deploy:
1. এই ZIP extract করো।
2. Netlify-এর বর্তমান site-এ Project configuration / Build settings থেকে Git repository connect করতে হবে, অথবা GitHub-এ এই ফাইলগুলো upload করে Netlify-তে import করতে হবে।
3. Build command ফাঁকা রাখো, Publish directory = "." (এই simple project-এর জন্য)।
4. Functions directory = "netlify/functions"।
5. package.json dependency install Netlify build-এ হবে।
6. Environment variables যোগ করে deploy করো।
7. প্রথমবার Admin login করো; তারপর Admin panel থেকে আলাদা Moderator username/password তৈরি করো।

এই starter-এ এখনো:
- সদস্য/রক্তদাতার ছবি URL দিয়ে দেওয়া যায়; সরাসরি image upload UI নেই।
- Donor registration public form নেই; donor add করার জন্য moderator/admin login লাগে।
- Email notification / Gmail alert নেই।
- Imported 67 donor records স্বয়ংক্রিয়ভাবে seed করা হয়নি; যাচাই ও সম্মতির পরে আলাদা import করতে হবে।

Netlify docs:
https://docs.netlify.com/build/functions/get-started/
https://docs.netlify.com/build/data-and-storage/netlify-blobs/
