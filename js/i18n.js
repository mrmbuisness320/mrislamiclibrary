/* Bengali interface. Brand name "MRM Islamic Library" stays English.
   Runs over the page text (and placeholders / titles) so every screen is shown in Bengali. */
const I18N = (() => {
  const D = {
    // ---- general / login
    'Back to sign in': 'সাইন ইনে ফিরে যান', 'Check your email': 'আপনার ইমেইল দেখুন', 'Choose a new password': 'নতুন পাসওয়ার্ড দিন', 'Close': 'বন্ধ করুন',
    'Confirm new password': 'নতুন পাসওয়ার্ড আবার দিন', 'Confirm password': 'পাসওয়ার্ড আবার দিন', 'Continue without an account': 'অ্যাকাউন্ট ছাড়াই চালিয়ে যান',
    'Create account': 'অ্যাকাউন্ট খুলুন', 'Email': 'ইমেইল', 'Forgot password?': 'পাসওয়ার্ড ভুলে গেছেন?', 'Home': 'হোম', 'Install this app': 'এই অ্যাপ ইনস্টল করুন',
    'Islamic Library': 'ইসলামিক লাইব্রেরি', 'Library': 'লাইব্রেরি', 'Main': 'প্রধান', 'New password': 'নতুন পাসওয়ার্ড', 'OK': 'ঠিক আছে',
    'Open it, then come back and sign in. Look in the spam folder too.': 'ইমেইলটি খুলে লিঙ্কে চাপুন, তারপর ফিরে এসে সাইন ইন করুন। স্প্যাম ফোল্ডারও দেখুন।',
    'Password': 'পাসওয়ার্ড', 'Prayer': 'নামাজ', 'Qibla': 'কিবলা', 'Quran': 'কুরআন', 'Quran · Prayer Times · Qibla · Books': 'কুরআন · নামাজের সময় · কিবলা · বই',
    'Resend verification email': 'যাচাইয়ের ইমেইল আবার পাঠান', 'Save password': 'পাসওয়ার্ড সংরক্ষণ করুন', 'Sections': 'বিভাগসমূহ', 'Show password': 'পাসওয়ার্ড দেখান',
    'Sign in': 'সাইন ইন', 'Sign out': 'সাইন আউট', 'We sent a verification link to': 'আমরা একটি যাচাইয়ের লিঙ্ক পাঠিয়েছি:', 'Your account': 'আপনার অ্যাকাউন্ট',
    'Sign up': 'নিবন্ধন করুন', 'Register': 'নিবন্ধন করুন', 'Full name': 'পুরো নাম', 'Name': 'নাম', 'Loading…': 'লোড হচ্ছে…',
    // ---- home
    'Add to your home screen': 'হোম স্ক্রিনে যোগ করুন', 'Admin panel': 'অ্যাডমিন প্যানেল', 'Al-Quran': 'আল-কুরআন', 'Browse Books': 'বই দেখুন', 'COLLECTION': 'সংগ্রহ দেখুন',
    'Compass': 'কম্পাস', 'Continue reading': 'পড়া চালিয়ে যান', 'DIVE INTO KNOWLEDGE, DISCOVER HERITAGE.': 'জ্ঞানের গভীরে ডুব দিন, ঐতিহ্য আবিষ্কার করুন।',
    'EXPLORE OUR': 'আমাদের', 'Email verified — welcome! ✓': 'ইমেইল যাচাই হয়েছে — স্বাগতম! ✓', 'Find Makkah': 'মক্কা খুঁজুন', 'Install the app': 'অ্যাপটি ইনস্টল করুন',
    'Islamic': 'ইসলামিক', 'LEARN MORE': 'আরও জানুন', 'Menu': 'মেনু', 'My profile': 'আমার প্রোফাইল', 'Next:': 'পরবর্তী:', 'Password updated ✓': 'পাসওয়ার্ড বদলানো হয়েছে ✓',
    'Please wait…': 'অপেক্ষা করুন…', 'Qur’anic': 'কুরআনিক', 'Recently added': 'নতুন যোগ হয়েছে', 'Salah Today': 'আজকের নামাজ', 'See all': 'সব দেখুন', 'Signed in ✓': 'সাইন ইন হয়েছে ✓',
    'Signed out': 'সাইন আউট হয়েছে', 'Something went wrong': 'কিছু একটা ভুল হয়েছে', 'Texts': 'গ্রন্থ', 'Times': 'সময়সূচি',
    'That email link has expired or was already used. Please request a new one.': 'ইমেইলের লিঙ্কটির মেয়াদ শেষ বা আগেই ব্যবহার হয়েছে। নতুন লিঙ্ক চেয়ে নিন।',
    'Welcome back, developer': 'স্বাগতম, ডেভেলপার', '“And say: My Lord, increase me in knowledge.” — Surah Ta-Ha 20:114': '“আর বলুন: হে আমার রব, আমার জ্ঞান বৃদ্ধি করে দিন।” — সূরা ত্বা-হা ২০:১১৪',
    // ---- library
    'Aa': 'Aa', 'Album not found': 'অ্যালবাম পাওয়া যায়নি', 'Back': 'ফিরে যান', 'Back to library': 'লাইব্রেরিতে ফিরে যান', 'Book not found': 'বই পাওয়া যায়নি',
    'Could not display inside the app': 'অ্যাপের ভেতরে দেখানো যায়নি', 'Could not load the library': 'লাইব্রেরি লোড করা যায়নি', 'Could not open album': 'অ্যালবাম খোলা যায়নি',
    'Download / open original': 'ডাউনলোড / মূল ফাইল খুলুন', 'If the book does not show,': 'বইটি না দেখা গেলে,', 'Listen': 'শুনুন', 'Next page': 'পরের পাতা', 'No books match your search.': 'আপনার খোঁজা বইটি পাওয়া যায়নি।',
    'Previous page': 'আগের পাতা', 'Search title, author or category…': 'নাম, লেখক বা বিভাগ খুঁজুন…', 'The library is empty': 'লাইব্রেরি এখনো খালি', 'Library is not connected yet': 'লাইব্রেরি এখনো সংযুক্ত হয়নি',
    'The website that hosts this file may block in-app reading. You can still open it directly.': 'যে ওয়েবসাইটে ফাইলটি আছে সেটি অ্যাপের ভেতরে পড়তে নাও দিতে পারে। চাইলে সরাসরি খুলতে পারেন।',
    'This album has no books yet.': 'এই অ্যালবামে এখনো কোনো বই নেই।', 'Zoom in': 'বড় করুন', 'Zoom out': 'ছোট করুন', 'open it in Google Drive': 'গুগল ড্রাইভে খুলুন', 'All': 'সব', 'Albums': 'অ্যালবাম', 'Books': 'বই',
    'Open': 'খুলুন', 'Your browser cannot read aloud.': 'আপনার ব্রাউজার পড়ে শোনাতে পারে না।', 'Read aloud': 'পড়ে শোনান', 'Stop': 'থামান', 'volumes': 'খণ্ড', 'volume': 'খণ্ড', 'Volume': 'খণ্ড', 'Download': 'ডাউনলোড',
    'Page': 'পাতা', 'of': 'এর', 'Loading book…': 'বই লোড হচ্ছে…', 'Open link': 'লিঙ্ক খুলুন',
    // ---- prayer
    'Calculation settings': 'হিসাবের সেটিং', 'Day': 'তারিখ', "Dhuhr / Jumu'ah": 'যোহর / জুমা', 'Fajr': 'ফজর', 'Hanafi (later Asr)': 'হানাফী (দেরিতে আসর)', 'Iftar': 'ইফতার', 'Isha': 'এশা', 'Asr': 'আসর',
    'Location updated': 'লোকেশন আপডেট হয়েছে', 'Method': 'পদ্ধতি', 'Monthly timetable': 'মাসের সময়সূচি', 'Next day': 'পরের দিন', 'Next month': 'পরের মাস', 'Next prayer': 'পরবর্তী নামাজ',
    'Play Adhan at prayer time': 'নামাজের সময় আজান বাজান', '(while the site is open)': '(সাইট খোলা থাকলে)', 'Prayer Times': 'নামাজের সময়', 'Previous day': 'আগের দিন', 'Previous month': 'আগের মাস',
    'Ramadan Mubarak': 'রমজান মোবারক', 'Sehri alarm': 'সেহরির অ্যালার্ম', 'Sehri ends': 'সেহরির শেষ', "Shafi'i / Maliki / Hanbali": 'শাফেয়ী / মালেকী / হাম্বলী', 'Sunrise': 'সূর্যোদয়', 'Dhuhr': 'যোহর', 'Maghrib': 'মাগরিব', "Jumu'ah": 'জুমা',
    'Maghrib (Iftar)': 'মাগরিব (ইফতার)', 'Adhan is off': 'আজান বন্ধ', 'Adhan is on — it plays while the site is open': 'আজান চালু — সাইট খোলা থাকলে বাজবে', 'Use my location': 'আমার লোকেশন ব্যবহার করুন', 'Asr method': 'আসরের পদ্ধতি', 'Location': 'লোকেশন',
    "Times can differ by 1–2 minutes from your local mosque. Follow your local masjid timetable for fasting and Jama'ah.": 'আপনার স্থানীয় মসজিদের সময়ের সাথে ১–২ মিনিটের পার্থক্য হতে পারে। রোজা ও জামাতের জন্য স্থানীয় মসজিদের সময়সূচি অনুসরণ করুন।',
    'Adhan': 'আজান', 'Ramadan': 'রমজান', 'Sehri time': 'সেহরির সময়', 'Stop adhan': 'আজান থামান', 'Stop for 3 minutes': '৩ মিনিটের জন্য থামান', 'Tap the screen once so the sound can play': 'শব্দ বাজাতে স্ক্রিনে একবার চাপুন',
    // ---- profile
    'Add MRM Islamic Library to your home screen — opens full-screen like a real app.': 'MRM Islamic Library আপনার হোম স্ক্রিনে যোগ করুন — আসল অ্যাপের মতো পুরো স্ক্রিনে খুলবে।', 'App installed ✓': 'অ্যাপ ইনস্টল হয়েছে ✓',
    'At least 6 characters': 'কমপক্ষে ৬টি অক্ষর', 'Change password': 'পাসওয়ার্ড বদলান', 'Email status': 'ইমেইলের অবস্থা', 'Install as an app': 'অ্যাপ হিসেবে ইনস্টল করুন', 'Last read': 'সর্বশেষ পড়া', 'Member since': 'যোগ দিয়েছেন',
    'My Profile': 'আমার প্রোফাইল', 'Prayer location': 'নামাজের লোকেশন', 'Profile': 'প্রোফাইল', 'Repeat new password': 'নতুন পাসওয়ার্ড আবার দিন', 'The two passwords do not match.': 'দুটি পাসওয়ার্ড মেলেনি।',
    'Update password': 'পাসওয়ার্ড আপডেট করুন', 'Use at least 6 characters.': 'কমপক্ষে ৬টি অক্ষর দিন।', 'You are using the site as a guest.': 'আপনি অতিথি হিসেবে সাইট ব্যবহার করছেন।', '✓ You are using the installed app.': '✓ আপনি ইনস্টল করা অ্যাপ ব্যবহার করছেন।',
    'Verified': 'যাচাই হয়েছে', 'Not verified': 'যাচাই হয়নি',
    // ---- qibla
    '(if it differs from a trusted compass)': '(নির্ভরযোগ্য কম্পাসের সাথে না মিললে)', 'Fine-tune': 'সূক্ষ্ম সমন্বয়', 'For best accuracy keep the phone level, stay away from magnets and metal, and move it in a figure “8” to calibrate.': 'সঠিক ফল পেতে ফোনটি সমান রাখুন, চুম্বক ও ধাতু থেকে দূরে থাকুন, আর ক্যালিব্রেট করতে ফোনটি “৮” আকারে ঘোরান।',
    'Qibla Compass': 'কিবলা কম্পাস', 'Signal': 'সিগন্যাল', 'Tap “Start compass”, then hold your phone flat and level.': '“কম্পাস চালু করুন” চাপুন, তারপর ফোনটি সমান করে ধরুন।', 'You face': 'আপনি মুখ করে আছেন', 'Start compass': 'কম্পাস চালু করুন', 'Stop compass': 'কম্পাস বন্ধ করুন',
    // ---- quran
    'All surahs': 'সব সূরা', 'Back to surahs': 'সূরার তালিকায় ফিরুন', 'Bengali meaning': 'বাংলা অর্থ', 'Bengali pronunciation': 'বাংলা উচ্চারণ', 'Bengali translation': 'বাংলা অনুবাদ', 'Bookmark this ayah': 'এই আয়াত সংরক্ষণ করুন',
    'Could not load': 'লোড করা যায়নি', 'Could not open surah': 'সূরা খোলা যায়নি', 'Download all 114 surahs once and the whole Quran works without internet.': 'একবার ১১৪টি সূরা ডাউনলোড করলে পুরো কুরআন ইন্টারনেট ছাড়াই চলবে।', 'Larger text': 'লেখা বড় করুন',
    'Listen to the Bengali meaning': 'বাংলা অর্থ শুনুন', 'No surah found.': 'কোনো সূরা পাওয়া যায়নি।', 'Not found': 'পাওয়া যায়নি', 'Read offline': 'অফলাইনে পড়ুন', 'Saved — you can continue from Home or the Quran page': 'সংরক্ষিত — হোম বা কুরআন পাতা থেকে চালিয়ে যেতে পারবেন',
    'Search surah by name or number…': 'সূরার নাম বা নম্বর খুঁজুন…', 'Smaller text': 'লেখা ছোট করুন', '✓ Done — the Quran works offline now': '✓ হয়ে গেছে — কুরআন এখন অফলাইনে চলবে', '✓ Downloaded': '✓ ডাউনলোড হয়েছে', 'Ayah': 'আয়াত', 'ayahs': 'আয়াত', 'Meccan': 'মক্কী', 'Medinan': 'মাদানী',
    // ---- pages
    'Describe the problem or your question…': 'সমস্যা বা প্রশ্নটি লিখুন…', 'Edition, language, volume…': 'সংস্করণ, ভাষা, খণ্ড…', 'App, website and video-editing work by MRM.': 'MRM-এর অ্যাপ, ওয়েবসাইট ও ভিডিও এডিটিং কাজ।', 'Author (optional)': 'লেখক (ঐচ্ছিক)', 'Book name *': 'বইয়ের নাম *',
    'Cannot find a book in the library? Write its name and we will try to add it.': 'লাইব্রেরিতে বই খুঁজে পাচ্ছেন না? বইয়ের নাম লিখুন, আমরা যোগ করার চেষ্টা করব।', 'Contact details will be added soon.': 'যোগাযোগের তথ্য শীঘ্রই যোগ করা হবে।', 'Get in touch': 'যোগাযোগ করুন', 'Need help?': 'সাহায্য লাগবে?',
    'Please fill the required field.': 'প্রয়োজনীয় ঘরটি পূরণ করুন।', 'Please wait a few seconds before sending again.': 'আবার পাঠানোর আগে কয়েক সেকেন্ড অপেক্ষা করুন।', 'Questions, suggestions or a copyright request? Reach us here.': 'প্রশ্ন, পরামর্শ বা কপিরাইট সংক্রান্ত অনুরোধ? এখানে আমাদের জানান।', 'Sent ✓': 'পাঠানো হয়েছে ✓',
    'Tell us about a problem, a wrong book or anything else. You can also write directly:': 'কোনো সমস্যা, ভুল বই বা অন্য কিছু জানান। সরাসরিও লিখতে পারেন:', 'The site is not connected to the database yet.': 'সাইটটি এখনো ডেটাবেসের সাথে যুক্ত হয়নি।', 'Your e-mail or phone (optional, so we can reply)': 'আপনার ইমেইল বা ফোন (ঐচ্ছিক, যেন উত্তর দিতে পারি)',
    'e.g. Riyadus Salihin': 'যেমন: রিয়াদুস সালিহীন', 'Terms & Conditions': 'শর্তাবলী', 'Developer': 'ডেভেলপার', 'Support': 'সাপোর্ট', 'Contact': 'যোগাযোগ', 'Request a PDF': 'পিডিএফ অনুরোধ',
    'Rules for using the site and its books': 'সাইট ও বই ব্যবহারের নিয়ম', 'Who built this library': 'এই লাইব্রেরি কে বানিয়েছেন', 'Report a problem or ask for help': 'সমস্যা জানান বা সাহায্য চান', 'Telegram and e-mail': 'টেলিগ্রাম ও ইমেইল', 'Ask for a book we do not have': 'যে বই নেই তা চেয়ে নিন',
    'Developed by MRM App Development': 'ডেভেলপড বাই MRM অ্যাপ ডেভেলপমেন্ট', 'Chat on Telegram': 'টেলিগ্রামে কথা বলুন', 'Telegram': 'টেলিগ্রাম', 'Facebook': 'ফেসবুক', 'Facebook page': 'ফেসবুক পেজ', 'Send message': 'বার্তা পাঠান', 'Send request': 'অনুরোধ পাঠান',
    'Your message *': 'আপনার বার্তা *', 'Note (optional)': 'নোট (ঐচ্ছিক)', 'Thank you! Your message was sent to the developer.': 'ধন্যবাদ! আপনার বার্তা ডেভেলপারের কাছে পাঠানো হয়েছে।', 'Thank you! Your request was sent. We will try to add the book.': 'ধন্যবাদ! আপনার অনুরোধ পাঠানো হয়েছে। আমরা বইটি যোগ করার চেষ্টা করব।',
    // ---- admin
    '(Google Drive “Anyone with the link” works too)': '(গুগল ড্রাইভের “লিঙ্ক আছে এমন যে কেউ” ফাইলও চলবে)', '(a series, e.g. “Hadith books” or “Prophets”)': '(একটি সিরিজ, যেমন “হাদীসের বই” বা “নবীদের কাহিনী”)', '(empty = built-in text)': '(খালি = তৈরি করা লেখা)',
    '(leave empty to detect automatically)': '(খালি রাখলে নিজে নিজে ধরবে)', '(only works if the other website allows copying)': '(অন্য ওয়েবসাইট কপি করতে দিলে তবেই চলবে)', '(optional — made automatically if empty)': '(ঐচ্ছিক — খালি থাকলে নিজে তৈরি হবে)', '(optional)': '(ঐচ্ছিক)',
    '(website names, watermarks — comma separated)': '(ওয়েবসাইটের নাম, ওয়াটারমার্ক — কমা দিয়ে আলাদা করুন)', 'Admin': 'অ্যাডমিন', 'Album': 'অ্যালবাম', 'Album created ✓': 'অ্যালবাম তৈরি হয়েছে ✓', 'Album deleted': 'অ্যালবাম মোছা হয়েছে', 'Author': 'লেখক', 'Author name': 'লেখকের নাম',
    'Book (PDF)': 'বই (পিডিএফ)', 'Book added ✓': 'বই যোগ হয়েছে ✓', 'Book added ✓ — Drive books keep their files in Google Drive': 'বই যোগ হয়েছে ✓ — ড্রাইভের বইয়ের ফাইল গুগল ড্রাইভেই থাকে', 'Book deleted': 'বই মোছা হয়েছে', 'Book link': 'বইয়ের লিঙ্ক', 'Book reads': 'বই পড়া',
    'Books added earlier by Drive link show “Open link”. This converts them so they are read inside the site, and makes their cover from the first page.': 'আগে ড্রাইভ লিঙ্কে যোগ করা বইয়ে “লিঙ্ক খুলুন” দেখায়। এটা সেগুলোকে সাইটের ভেতরে পড়ার মতো করে দেয় এবং প্রথম পাতা থেকে কভার বানায়।',
    'Calculated from the files you uploaded here. Change the limit in': 'এখানে আপলোড করা ফাইল থেকে হিসাব করা। সীমা বদলাতে', 'Cancel': 'বাতিল', 'Category': 'বিভাগ', 'Choose the book (PDF) first.': 'আগে বই (পিডিএফ) বেছে নিন।', 'Convert Drive books now': 'ড্রাইভের বই এখনই রূপান্তর করুন',
    'Cover photo': 'কভার ছবি', 'Delete': 'মুছুন', 'Delete album': 'অ্যালবাম মুছুন', 'Delete this message?': 'এই বার্তাটি মুছবেন?', 'Designing a cover…': 'কভার ডিজাইন হচ্ছে…', 'Developer Facebook page link': 'ডেভেলপারের ফেসবুক পেজের লিঙ্ক', 'Developer access only': 'শুধু ডেভেলপারের জন্য', 'Developer e-mail': 'ডেভেলপারের ইমেইল',
    'Developer line': 'ডেভেলপার লাইন', 'Developer phone': 'ডেভেলপারের ফোন', 'Downloading from the link…': 'লিঙ্ক থেকে নামানো হচ্ছে…', 'Drive books converted ✓': 'ড্রাইভের বই রূপান্তরিত হয়েছে ✓', 'Drive folder link': 'ড্রাইভ ফোল্ডারের লিঙ্ক', 'Edit': 'সম্পাদনা', 'Edit book': 'বই সম্পাদনা',
    'First day (optional)': 'প্রথম দিন (ঐচ্ছিক)', 'Fix old Google Drive books': 'পুরনো গুগল ড্রাইভ বই ঠিক করুন', 'Folder imported ✓': 'ফোল্ডার ইমপোর্ট হয়েছে ✓', 'Generate a new automatic cover': 'নতুন স্বয়ংক্রিয় কভার বানান', 'If this shows an error, run': 'এতে ভুল দেখালে চালান', 'Last day (optional)': 'শেষ দিন (ঐচ্ছিক)',
    'Making cover from the first page…': 'প্রথম পাতা থেকে কভার বানানো হচ্ছে…', 'Making the cover from the first page…': 'প্রথম পাতা থেকে কভার বানানো হচ্ছে…', 'Making the cover smaller…': 'কভার ছোট করা হচ্ছে…', 'New album name': 'নতুন অ্যালবামের নাম', 'No albums yet. Create the first one below.': 'এখনো কোনো অ্যালবাম নেই। নিচে প্রথমটি বানান।', 'No books yet.': 'এখনো কোনো বই নেই।',
    'No old Drive books found — nothing to convert.': 'পুরনো ড্রাইভ বই পাওয়া যায়নি — রূপান্তরের কিছু নেই।', 'No requests yet.': 'এখনো কোনো অনুরোধ নেই।', 'No users yet.': 'এখনো কোনো ব্যবহারকারী নেই।', 'PDF or text file': 'পিডিএফ বা টেক্সট ফাইল', 'Paste the folder link (it contains /folders/…).': 'ফোল্ডারের লিঙ্ক দিন (এতে /folders/… থাকে)।',
    'Please sign in with the developer account.': 'ডেভেলপার অ্যাকাউন্ট দিয়ে সাইন ইন করুন।', 'Put into album': 'অ্যালবামে রাখুন', 'Ramadan mode': 'রমজান মোড', 'Ramadan mode on (Sehri alarm + Sehri/Iftar times for everyone)': 'রমজান মোড চালু (সবার জন্য সেহরির অ্যালার্ম + সেহরি/ইফতারের সময়)', 'Ramadan settings saved ✓': 'রমজানের সেটিং সংরক্ষিত ✓',
    'Reading the Drive file…': 'ড্রাইভের ফাইল পড়া হচ্ছে…', 'Reading the folder…': 'ফোল্ডার পড়া হচ্ছে…', 'Registered users': 'নিবন্ধিত ব্যবহারকারী', 'Rename': 'নাম বদলান', 'Replace cover photo': 'কভার ছবি বদলান', 'Requests & support messages': 'অনুরোধ ও সাপোর্ট বার্তা', 'Reset view counter to 0': 'ভিউ কাউন্টার ০ করুন',
    'Save': 'সংরক্ষণ', 'Save Ramadan settings': 'রমজানের সেটিং সংরক্ষণ করুন', 'Save a copy in my storage': 'আমার স্টোরেজে কপি রাখুন', 'Save site info': 'সাইটের তথ্য সংরক্ষণ করুন', 'Saved ✓': 'সংরক্ষিত ✓', 'Saving book…': 'বই সংরক্ষণ হচ্ছে…', 'Saving cover…': 'কভার সংরক্ষণ হচ্ছে…', 'Saving…': 'সংরক্ষণ হচ্ছে…',
    'Seerah, Hadith, Fiqh…': 'সীরাত, হাদীস, ফিকহ…', 'Sehri alarm: minutes before Fajr': 'সেহরির অ্যালার্ম: ফজরের কত মিনিট আগে', 'Select': 'বাছুন', 'Select all': 'সব বাছুন', 'Select by album…': 'অ্যালবাম ধরে বাছুন…', 'Short note (optional)': 'ছোট নোট (ঐচ্ছিক)', 'Shown on the Developer, Contact, Support and Terms pages. Empty fields are hidden.': 'ডেভেলপার, যোগাযোগ, সাপোর্ট ও শর্তাবলী পাতায় দেখানো হয়। ফাঁকা ঘর লুকানো থাকে।',
    'Site info saved ✓': 'সাইটের তথ্য সংরক্ষিত ✓', 'Site info, contact & terms': 'সাইটের তথ্য, যোগাযোগ ও শর্তাবলী', 'Storage': 'স্টোরেজ', 'Storage free': 'স্টোরেজ খালি', 'Storage used': 'স্টোরেজ ব্যবহৃত', 'Terms & Conditions text': 'শর্তাবলীর লেখা', 'Title': 'নাম', 'Trying to make a cover from the PDF…': 'পিডিএফ থেকে কভার বানানোর চেষ্টা চলছে…',
    'Type an album name first': 'আগে অ্যালবামের নাম লিখুন', 'Uploading file… (large PDFs can take a while)': 'ফাইল আপলোড হচ্ছে… (বড় পিডিএফে সময় লাগতে পারে)', 'Uploading to your storage…': 'আপনার স্টোরেজে আপলোড হচ্ছে…', 'Volume no.': 'খণ্ড নং', 'Website Facebook link (optional)': 'ওয়েবসাইটের ফেসবুক লিঙ্ক (ঐচ্ছিক)', 'Website Telegram link': 'ওয়েবসাইটের টেলিগ্রাম লিঙ্ক',
    'Website contact e-mail': 'ওয়েবসাইটের যোগাযোগ ইমেইল', 'Website visits': 'ওয়েবসাইট ভিজিট', 'Words to cut from file names': 'ফাইলের নাম থেকে বাদ দেওয়ার শব্দ', 'e.g. All volumes': 'যেমন: সব খণ্ড', 'e.g. Bangla Behesti Zewar — Part 1': 'যেমন: বাংলা বেহেশতি জেওর — ১ম খণ্ড', 'e.g. Hadith': 'যেমন: হাদীস', 'e.g. boimate.com, mysite, scanned by xyz': 'যেমন: boimate.com, আমার-সাইট',
    'if you upgrade your Supabase plan. Books added only by link use no storage.': 'যদি Supabase প্ল্যান আপগ্রেড করেন। শুধু লিঙ্কে যোগ করা বই কোনো স্টোরেজ নেয় না।', 'in Supabase to see registered users here.': 'Supabase-এ, তাহলে এখানে নিবন্ধিত ব্যবহারকারী দেখা যাবে।', 'once.': 'একবার।', '— none —': '— কিছু নেই —', 'Users': 'ব্যবহারকারী', 'Recent sign-ups': 'নতুন নিবন্ধন',
    'run once. With dates set, the alarm runs automatically only from the first to the last day.': 'একবার চালাতে হবে। তারিখ দিলে অ্যালার্ম শুধু প্রথম থেকে শেষ দিন পর্যন্ত নিজে চলবে।', 'Needs': 'দরকার', 'Run': 'চালান', 'Sections only work with PDF books that are uploaded or linked as a direct PDF (not Google Drive links).': 'বিভাগ শুধু আপলোড করা বা সরাসরি পিডিএফ লিঙ্কের বইয়ে চলে (গুগল ড্রাইভ লিঙ্কে নয়)।',
    'Put all volumes (PDF) of a book in one Drive folder, set the folder to “Anyone with the link – Viewer”, paste the link here. Files with the same name (Part 1, Part 2 …) become one album; different names become separate books. Website names and “copy” are cut from the names; the cover is the first page. People read it inside the site.': 'একটি বইয়ের সব খণ্ড (পিডিএফ) গুগল ড্রাইভের একটি ফোল্ডারে রাখুন, ফোল্ডারটি “লিঙ্ক আছে এমন যে কেউ – দর্শক” করুন, তারপর লিঙ্কটি এখানে দিন। একই নামের ফাইল (খণ্ড ১, খণ্ড ২ …) একটি অ্যালবাম হবে; আলাদা নামের বই আলাদা হবে। নাম থেকে ওয়েবসাইটের নাম ও “copy” কেটে দেওয়া হয়; কভার হয় প্রথম পাতা। সবাই সাইটের ভেতরেই পড়তে পারবে।'
  };

  Object.assign(D, {
    'Calculated on your device for every day': 'প্রতিদিনের জন্য আপনার ডিভাইসেই হিসাব করা', 'Karachi (Bangladesh, India, Pakistan)': 'করাচি (বাংলাদেশ, ভারত, পাকিস্তান)', 'Muslim World League': 'মুসলিম ওয়ার্ল্ড লীগ', 'Egyptian General Authority': 'মিশরীয় জেনারেল অথরিটি', 'ISNA (North America)': 'ISNA (উত্তর আমেরিকা)',
    'Umm al-Qura (Makkah)': 'উম্মুল কুরা (মক্কা)', 'Find the direction of the Kaaba': 'কাবার দিক খুঁজে নিন', 'Islamic books & biographies': 'ইসলামিক বই ও জীবনী', 'Open the admin panel to add your first book.': 'প্রথম বই যোগ করতে অ্যাডমিন প্যানেল খুলুন।', 'Add': 'যোগ করুন',
    'Open the browser menu (⋮) and choose “Install app” or “Add to Home screen”. If you do not see it, open this site in Chrome (Android) or Edge/Chrome (desktop).': 'ব্রাউজারের মেনু (⋮) খুলে “Install app” বা “Add to Home screen” বেছে নিন। না দেখলে সাইটটি Chrome (অ্যান্ড্রয়েড) বা Edge/Chrome (ডেস্কটপ) এ খুলুন।',
    'Your account on MRM Islamic Library': 'MRM Islamic Library-তে আপনার অ্যাকাউন্ট', 'Developer / Admin': 'ডেভেলপার / অ্যাডমিন', 'Open Admin Panel': 'অ্যাডমিন প্যানেল খুলুন', 'Install app': 'অ্যাপ ইনস্টল', '114 surahs · Arabic · Transliteration · Bengali': '১১৪টি সূরা · আরবি · উচ্চারণ · বাংলা', 'Download full Quran': 'পুরো কুরআন ডাউনলোড করুন', 'Failed to fetch': 'ইন্টারনেট সংযোগ পাওয়া যায়নি',
    'Create album': 'অ্যালবাম বানান', 'Album from a Google Drive folder': 'গুগল ড্রাইভ ফোল্ডার থেকে অ্যালবাম', 'Import folder': 'ফোল্ডার ইমপোর্ট করুন', 'Split one PDF into sections': 'একটি পিডিএফ ভাগ করে আলাদা বই বানান', 'Make separate entries (e.g. one per prophet) from a single PDF — no extra storage used. Each line:': 'একটি পিডিএফ থেকে আলাদা আলাদা এন্ট্রি (যেমন প্রতি নবীর জন্য একটি) — বাড়তি স্টোরেজ লাগে না। প্রতিটি লাইন:',
    'Name | first page | last page': 'নাম | প্রথম পাতা | শেষ পাতা', 'Create sections': 'বিভাগ তৈরি করুন', 'Add a book': 'বই যোগ করুন', 'Upload file': 'ফাইল আপলোড', 'From link': 'লিঙ্ক থেকে', 'Add book': 'বই যোগ করুন', 'Views per book': 'বই অনুযায়ী ভিউ', 'Manage books': 'বই পরিচালনা', 'js/config.js': 'js/config.js',
    'Signed in as admin@test.com': 'সাইন ইন: admin@test.com', 'Download all': 'সব ডাউনলোড', 'Albums (series)': 'অ্যালবাম (সিরিজ)', 'Prophets · Part 1': 'নবীদের কাহিনী · ১ম খণ্ড', 'Prophets · Part 2': 'নবীদের কাহিনী · ২য় খণ্ড', 'Users': 'ব্যবহারকারী', 'Visits': 'ভিজিট',
    'Developed by MRM App Development ': 'ডেভেলপড বাই MRM অ্যাপ ডেভেলপমেন্ট',
    '@placeholder': ''
  });
  const PH = { 'Developed by MRM App Development': 'ডেভেলপড বাই MRM অ্যাপ ডেভেলপমেন্ট', 'https://facebook.com/…': 'https://facebook.com/…', 'https://t.me/… or @name': 'https://t.me/… বা @নাম', 'e.g. Hadith': 'যেমন: হাদীস', 'e.g. All volumes': 'যেমন: সব খণ্ড', 'Name | 12 | 50': 'নাম | ১২ | ৫০', 'https://…/book.pdf': 'https://…/book.pdf', 'Author name': 'লেখকের নাম', 'Seerah, Hadith, Fiqh…': 'সীরাত, হাদীস, ফিকহ…' };
  Object.assign(D, PH);
  Object.assign(D, { 'Shrink covers': 'কভার ছোট করুন', 'Makes covers you added earlier much smaller (same look, fewer megabytes). New covers are shrunk automatically.': 'আগে যোগ করা কভারগুলো অনেক ছোট করে (দেখতে একই, এমবি কম)। নতুন কভার নিজে থেকেই ছোট হয়ে সেভ হয়।', 'Shrink all covers now': 'সব কভার এখনই ছোট করুন', 'Making the cover smaller…': 'কভার ছোট করা হচ্ছে…' });
  Object.assign(D, { 'Drive folders updated:': 'ড্রাইভ ফোল্ডার আপডেট হয়েছে:' });
  Object.assign(D, { 'Read offline': 'অফলাইনে পড়ুন', 'Saving…': 'সেভ হচ্ছে…', 'Saved offline ✓': 'অফলাইনে সেভ আছে ✓', 'Offline books': 'অফলাইন বই', 'Books saved on this phone': 'এই ফোনে সেভ করা বই', 'Remove': 'মুছুন', 'Remove this book from this phone?': 'এই বইটা ফোন থেকে মুছে ফেলবেন?', 'Removed from this phone': 'ফোন থেকে মুছে ফেলা হয়েছে', 'Saved — you can read it without internet ✓': 'সেভ হয়েছে — ইন্টারনেট ছাড়াই পড়তে পারবেন ✓', 'No saved books yet. Open a book and press “Read offline”.': 'এখনো কোনো বই সেভ করা নেই। বই খুলে “অফলাইনে পড়ুন” চাপুন।', 'Drive check': 'ড্রাইভ পরীক্ষা', 'Paste a Google Drive file link and press Check. It tests every API key and tells you exactly why a book does not open.': 'গুগল ড্রাইভ ফাইলের লিঙ্ক দিয়ে “Check” চাপুন। প্রতিটা API চাবি পরীক্ষা হবে, আর কেন বই খুলছে না সেটা লিখে দেখাবে।', 'Check': 'পরীক্ষা করুন' });
  Object.assign(D, { 'Site texts': 'সাইটের লেখা', 'Hijri date shift (days)': 'হিজরি তারিখ সমন্বয় (দিন)' });
  Object.assign(D, { 'Prayer Times': 'নামাজের সময়সূচি', 'Qibla Compass': 'কিবলা কম্পাস', 'Quran': 'কুরআন', 'Al-Quran': 'আল-কুরআন', 'Salah Today': 'আজকের নামাজ', 'Find Makkah': 'মক্কার দিক', 'Browse Books': 'বই দেখুন', 'Quran · Prayer Times · Qibla · Books': 'কুরআন · নামাজের সময়সূচি · কিবলা · বই', "Jumu'ah": 'জুমা', 'Dhuhr': 'যোহর', 'Dhuhr time (your mosque, optional)': 'যোহরের সময় (আপনার মসজিদ, ঐচ্ছিক)', "Jumu'ah time (optional)": 'জুমার সময় (ঐচ্ছিক)' });
  Object.assign(D, {
    'Wrong email or password.': 'ইমেইল বা পাসওয়ার্ড ভুল।',
    'Please verify your email first. Open the link we sent you (check the spam folder too).': 'আগে ইমেইল যাচাই করুন। আমাদের পাঠানো লিঙ্কটি খুলুন (স্প্যাম ফোল্ডারও দেখুন)।',
    'This email is already registered. Please sign in instead.': 'এই ইমেইল আগেই নিবন্ধিত। অনুগ্রহ করে সাইন ইন করুন।',
    'If this email has an account, a password reset link is on its way.': 'এই ইমেইলে অ্যাকাউন্ট থাকলে পাসওয়ার্ড রিসেট লিঙ্ক পাঠানো হচ্ছে।',
    'Password is too weak. Use at least 8 characters.': 'পাসওয়ার্ড দুর্বল। অন্তত ৮ অক্ষর দিন।',
    'Open your browser menu (⋮) and choose “Install app” or “Add to Home screen”.': 'ব্রাউজারের মেনু (⋮) খুলে “অ্যাপ ইনস্টল” বা “হোম স্ক্রিনে যোগ করুন” বেছে নিন।'
  });
  const PRE = [
    ['Saving ', 'সেভ হচ্ছে '],
    ['Could not add the book: ', 'বইটি যোগ করা যায়নি: '], ['Could not create: ', 'তৈরি করা যায়নি: '], ['Could not delete: ', 'মোছা যায়নি: '], ['Could not load data', 'ডেটা লোড করা যায়নি'], ['Could not save: ', 'সংরক্ষণ করা যায়নি: '],
    ['Could not send: ', 'পাঠানো যায়নি: '], ['Could not save — run ', 'সংরক্ষণ করা যায়নি — আগে চালান '], ['Stopped: ', 'থেমে গেছে: '], ['Not available yet — run ', 'এখনো চালু হয়নি — Supabase-এ চালান '], ['Welcome back, ', 'স্বাগতম, '],
    ['Converting ', 'রূপান্তর হচ্ছে '], ['Done: ', 'শেষ: '], ['Removing a book', 'ড্রাইভে নেই এমন একটি বই সরানো হচ্ছে']
  ];
  const RX = [
    [/^Cover (\d+) of (\d+)…$/, (m, a, b) => `কভার ${a} / ${b}…`], [/^Done: (\d+) covers shrunk, ([\d.]+) MB saved\.$/, (m, a, b) => `হয়েছে: ${a}টি কভার ছোট হয়েছে, ${b} এমবি বেঁচেছে।`],
    [/^(\d+) new book covers made ✓$/, (m, n) => `${n}টি নতুন বইয়ের কভার তৈরি হয়েছে ✓`],
    [/^Drive folders updated: (\d+) new, (\d+) removed ✓$/, (m, a, r) => `ড্রাইভ ফোল্ডার আপডেট হয়েছে: ${a}টি নতুন, ${r}টি মুছে গেছে ✓`],
    [/^(.*) · default city$/, (m, a) => a + ' · ডিফল্ট শহর'], [/^from North, clockwise · (.+) km to the Kaaba$/, (m, d) => `উত্তর থেকে ঘড়ির কাঁটার দিকে · কাবা ${d} কিমি দূরে`],
    [/^Location: (.*) \((.*)\) — default city\. Tap “Use my location” for accuracy\.$/, (m, n, c) => `লোকেশন: ${n} (${c}) — ডিফল্ট শহর। সঠিক ফলের জন্য “আমার লোকেশন ব্যবহার করুন” চাপুন।`],
    [/^Location: (.*) \((.*)\)$/, (m, n, c) => `লোকেশন: ${n} (${c})`], [/^(\d+) (Mon|Tue|Wed|Thu|Fri|Sat|Sun)$/, (m, d, w) => `${d} ${({ Mon: 'সোম', Tue: 'মঙ্গল', Wed: 'বুধ', Thu: 'বৃহ', Fri: 'শুক্র', Sat: 'শনি', Sun: 'রবি' })[w]}`],
    [/^(\d+) Fri$/, (m, d) => `${d} শুক্র`], [/^Signed in as (.+)$/, (m, e) => 'সাইন ইন: ' + e], [/^(.+) GB of (.+) GB \((.+)%\)$/, (m, a, b, c) => `${a} GB / ${b} GB (${c}%)`], [/^(\d+) surahs · (.*)$/, (m, n) => `${n}টি সূরা`],
    [/^Next: (.+)$/, (m, a) => 'পরবর্তী: ' + a], [/^Volume (\d+) of (\d+): making the cover…$/, (m, a, b) => `${b}টির মধ্যে ${a}: কভার বানানো হচ্ছে…`], [/^Book (\d+) of (\d+): making the cover…$/, (m, a, b) => `${b}টির মধ্যে বই ${a}: কভার বানানো হচ্ছে…`],
    [/^(\d+) books deleted ✓$/, (m, n) => `${n}টি বই মোছা হয়েছে ✓`], [/^Delete (\d+) selected books\?/, (m, n) => `${n}টি বই মুছবেন?`], [/^Delete selected \((\d+)\)$/, (m, n) => `বাছাই করা মুছুন (${n})`],
    [/^Manage books \((\d+)\)$/, (m, n) => `বই পরিচালনা (${n})`], [/^(\d+) volumes?$/, (m, n) => `${n}টি খণ্ড`], [/^(\d+) books?$/, (m, n) => `${n}টি বই`], [/^Ayah (\d+)$/, (m, n) => `আয়াত ${n}`], [/^(\d+) ayahs$/, (m, n) => `${n}টি আয়াত`],
    [/^(.+) · Ayah (\d+)$/, (m, a, n) => `${a} · আয়াত ${n}`], [/^(.+) time$/, (m, a) => (({ Fajr: 'ফজরের', Dhuhr: 'যোহরের', Asr: 'আসরের', Maghrib: 'মাগরিবের', Isha: 'এশার' })[a] || a) + ' সময়'],
    [/^Sehri ends at (.+) \(Fajr\)$/, (m, t) => `সেহরি শেষ ${t} (ফজর)`], [/^in (\d+)h (\d+)m (\d+)s$/, (m, h, mi, s) => `${h} ঘণ্টা ${mi} মিনিট ${s} সেকেন্ড পরে`], [/^in (\d+)h (\d+)m$/, (m, h, mi) => `${h} ঘণ্টা ${mi} মিনিট পরে`], [/^in (\d+)m (\d+)s$/, (m, mi, s) => `${mi} মিনিট ${s} সেকেন্ড পরে`],
    [/^Converting (\d+) of (\d+): (.*)$/, (m, a, b, t) => `${b}টির মধ্যে ${a} রূপান্তর হচ্ছে: ${t}`], [/^Done: (\d+) converted, (\d+) skipped.*$/, (m, a, b) => `শেষ: ${a}টি রূপান্তরিত, ${b}টি বাদ (শেয়ার করা পিডিএফ নয়)।`],
    [/^Done: (\d+) albums \+ (\d+) single books \((\d+) files\)\. New: (\d+), removed: (\d+)\.$/, (m, a, s, t, n, r) => `শেষ: ${a}টি অ্যালবাম + ${s}টি আলাদা বই (${t}টি ফাইল)। নতুন: ${n}, সরানো: ${r}।`]
  ];
  const BN = '০১২৩৪৫৬৭৮৯', AR = /[؀-ۿݐ-ݿ]/;
  const bnd = s => s.replace(/\S+/g, tok => /[A-Za-z@_]/.test(tok) ? tok : tok.replace(/\d/g, d => BN[d]));
  const dayWord = (h, pm) => pm ? (h === 12 || h < 3 ? 'দুপুর' : h < 6 ? 'বিকাল' : h < 8 ? 'সন্ধ্যা' : 'রাত') : (h === 12 || h < 4 ? 'রাত' : h < 6 ? 'ভোর' : 'সকাল');
  const times = s => s.replace(/(\d{1,2}):(\d{2})\s?(AM|PM)/g, (m, h, mi, ap) => `${dayWord(+h, ap === 'PM')} ${h}:${mi}`);
  const MONTH = { January: 'জানুয়ারি', February: 'ফেব্রুয়ারি', March: 'মার্চ', April: 'এপ্রিল', May: 'মে', June: 'জুন', July: 'জুলাই', August: 'আগস্ট', September: 'সেপ্টেম্বর', October: 'অক্টোবর', November: 'নভেম্বর', December: 'ডিসেম্বর' };
  const MON3 = { Jan: 'জানু', Feb: 'ফেব্রু', Mar: 'মার্চ', Apr: 'এপ্রিল', Jun: 'জুন', Jul: 'জুলাই', Aug: 'আগস্ট', Sep: 'সেপ্টে', Oct: 'অক্টো', Nov: 'নভে', Dec: 'ডিসে' };
  const WEEK = { Saturday: 'শনিবার', Sunday: 'রবিবার', Monday: 'সোমবার', Tuesday: 'মঙ্গলবার', Wednesday: 'বুধবার', Thursday: 'বৃহস্পতিবার', Friday: 'শুক্রবার' };
  const HIJRI = { 'Muharram': 'মুহাররম', 'Safar': 'সফর', "Rabiʻ I": 'রবিউল আউয়াল', "Rabiʻ II": 'রবিউস সানি', 'Jumada I': 'জমাদিউল আউয়াল', 'Jumada II': 'জমাদিউস সানি', 'Rajab': 'রজব', "Shaʻban": 'শাবান', 'Ramadan': 'রমজান', 'Shawwal': 'শাওয়াল', "Dhuʻl-Qiʻdah": 'জিলকদ', "Dhuʻl-Hijjah": 'জিলহজ' };
  let OV = {}; try { OV = JSON.parse(localStorage.getItem('siteTexts') || '{}') || {}; } catch { OV = {}; }
  async function loadOv() {   // texts the developer changed in the admin panel
    try {
      if (typeof sb === 'undefined' || !sb) return;
      const { data, error } = await sb.from('site_settings').select('value').eq('key', 'texts').maybeSingle();
      if (error || !data) return;
      const v = data.value || {}, a = JSON.stringify(v), b = JSON.stringify(OV);
      if (a !== b) { try { localStorage.setItem('siteTexts', a); } catch { /* ignore */ } OV = v; if (!sessionStorage.getItem('ovReload')) { sessionStorage.setItem('ovReload', '1'); location.reload(); } }
    } catch { /* table not ready */ }
  }
  function tr(raw) {
    if (raw && /[\[(]\s*[\])]/.test(raw)) raw = raw.replace(/\s*[\[(]\s*[\])]/g, '');
    if (!raw || !/[A-Za-z0-9]/.test(raw)) return raw;
    const lead = raw.match(/^\s*/)[0], trail = raw.match(/\s*$/)[0]; let t = raw.trim(); if (!t) return raw;
    t = t.replace(/&amp;/g, '&');
    t = t.replace(/\s·\sin\s((?:\d+\s?[hms]\s?)+)$/, (m, d) => ' · ' + d.replace(/(\d+)\s?h/, '$1 ঘণ্টা').replace(/(\d+)\s?m/, '$1 মিনিট').replace(/(\d+)\s?s/, '$1 সেকেন্ড').trim() + ' পরে');
    t = t.replace(/ in Supabase\. \(relation does not exist\)/, ' (টেবিল এখনো নেই)').replace(/\bof (\d)/, 'এর মধ্যে $1').replace(/“Install app” বা “Add to Home screen”/, '“অ্যাপ ইনস্টল” বা “হোম স্ক্রিনে যোগ করুন”').replace(/Badarganj, Rangpur/g, 'বদরগঞ্জ, রংপুর').replace(/\bGB\b/g, 'জিবি');
    let out = OV[t] !== undefined ? OV[t] : D[t];
    if (out === undefined) { for (const [rx, fn] of RX) { const m = t.match(rx); if (m) { out = fn(...m); break; } } }
    if (out === undefined) { for (const [p, b] of PRE) if (t.startsWith(p)) { out = b + t.slice(p.length); break; } }
    if (out === undefined) {
      out = t;
      for (const [k, v] of Object.entries(WEEK)) out = out.replace(k, v);
      for (const [k, v] of Object.entries(MONTH)) out = out.replace(new RegExp('\\b' + k + '\\b'), v);
      for (const [k, v] of Object.entries(MON3)) out = out.replace(new RegExp('\\b' + k + '\\b'), v);
      for (const [k, v] of Object.entries(HIJRI)) out = out.replace(k, v);
      out = out.replace(/\bBC\b|\bAH\b/g, m => m === 'AH' ? 'হিজরি' : '');
    }
    if (!AR.test(out)) out = bnd(times(out));
    return lead + out + trail;
  }
  const SKIP = ['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE', 'INPUT', 'svg', 'SVG']; let busy = false;
  function fix(node) {
    if (node.nodeType === 3) { const p = node.parentElement; if (!p || SKIP.includes(p.tagName) || p.closest('[data-noi18n],[lang="ar"],.ar,.s-ar,.sh-ar,.ayah-ar')) return; const v = tr(node.nodeValue); if (v !== node.nodeValue) node.nodeValue = v; return; }
    if (node.nodeType !== 1 || node.closest('[data-noi18n]')) return;
    for (const a of ['placeholder', 'aria-label', 'title', 'alt']) if (node.hasAttribute(a)) { const v = tr(node.getAttribute(a)); if (v !== node.getAttribute(a)) node.setAttribute(a, v); }
    if (node.tagName === 'INPUT' && /^(button|submit)$/.test(node.type)) node.value = tr(node.value);
    if (SKIP.includes(node.tagName)) return;
    node.childNodes.forEach(fix);
  }
  const obs = new MutationObserver(ms => {
    if (busy) return; busy = true;
    try { for (const m of ms) { if (m.type === 'childList') m.addedNodes.forEach(fix); else if (m.type === 'characterData') fix(m.target); else fix(m.target); } } finally { obs.takeRecords(); busy = false; }
  });
  function start() { fix(document.body); obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'aria-label', 'title', 'alt'] }); document.documentElement.lang = 'bn'; }
  const _c = window.confirm.bind(window), _a = window.alert.bind(window);
  window.confirm = m => _c(tr(String(m))); window.alert = m => _a(tr(String(m)));
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  setTimeout(loadOv, 600);
  return { tr, list: () => Object.entries(D).filter(([k]) => /[A-Za-z]/.test(k)), overrides: () => ({ ...OV }), setOverrides: o => { OV = { ...o }; try { localStorage.setItem('siteTexts', JSON.stringify(OV)); } catch { /* ignore */ } } };
})();
