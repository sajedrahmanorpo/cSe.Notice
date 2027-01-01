<p align="center">
  <img src="assets/logo.svg" alt="CSE নোটিশ লোগো" width="160">
</p>

<h1 align="center">cSe. নোটিশ</h1>

Chrome extension that alerts you only when a new NU CSE (Professional Honours) notice is published.

<p align="center">
  বাংলা · English
</p>

<p align="center">
  <img alt="Chrome Manifest V3" src="https://img.shields.io/badge/Chrome-Manifest%20V3-20303c">
  <img alt="NU CSE notices" src="https://img.shields.io/badge/NU%20CSE-notices-e4573d">
</p>

<p align="center">
  <a href="https://github.com/sajedrahmanorpo/cSe.Notice/releases">
    <img alt="Download ZIP" src="https://img.shields.io/badge/Download%20ZIP-e4573d?style=for-the-badge">
  </a>
</p>

জাতীয় বিশ্ববিদ্যালয়ের [পরীক্ষার নোটিশের পেজ](https://www.nu.ac.bd/examination-notice.php)
থেকে শুধু **CSE (প্রফেশনাল অনার্স)** নোটিশ এলে Chrome-এ নোটিফিকেশন দেয়।
BBA, ECE, THM-সহ অন্য প্রফেশনাল কোর্স, সাধারণ অনার্স, ডিগ্রি, মাস্টার্স —
কোনোটাই জানাবে না। MCSE (মাস্টার্স ইন CSE)-ও বাদ।

সমন্বিত নোটিশ, যেখানে CSE-সহ সব প্রফেশনাল কোর্স থাকে
(যেমন "সমন্বিত ১০ টি কোর্সের … ফরম পূরণের সময় বৃদ্ধি"), সেগুলোও জানাবে।
না চাইলে পপআপ থেকে বন্ধ করে দেওয়া যাবে।

## Install

1. ZIP ফাইলটি আনজিপ করো।
2. Chrome-এ `chrome://extensions` খোলো।
3. উপরের ডান দিক থেকে **Developer mode** চালু করো।
4. **Load unpacked** চেপে আনজিপ করা ফোল্ডারটি বেছে নাও।
5. টুলবারে পাজল আইকন থেকে **CSE নোটিশ** পিন করে রাখো।
6. আইকনে ক্লিক করে **Test Notification** চেপে দেখো নোটিফিকেশন আসে কি না।
   না এলে Windows বা macOS-এর নোটিফিকেশন সেটিংসে Chrome অনুমোদিত আছে কি না দেখো।

## How It Works

- প্রতি 30 মিনিট পর পর NU পেজ চেক করে। পপআপ থেকে 15 মিনিট, 1 ঘণ্টা বা 3 ঘণ্টা করা যায়।
- প্রথমবার ইনস্টল করলে পুরোনো নোটিশগুলো "দেখা" হিসেবে রেখে দেয়,
  তাই পুরোনো নোটিশের নোটিফিকেশন আসে না। শুধু নতুন CSE নোটিশ এলে জানায়।
- নোটিফিকেশনে ক্লিক করলে নোটিশের PDF খুলবে।
- আইকনের উপরে ব্যাজে না-দেখা নতুন নোটিশের সংখ্যা দেখায়।
- পপআপে শেষ CSE নোটিশগুলো, শেষ চেকের সময় আর সেটিংস থাকে।

## Good to Know

- **Chrome খোলা থাকতে হবে।** কম্পিউটার বন্ধ থাকলে বা Chrome পুরোপুরি বন্ধ থাকলে
  চেক হবে না। Chrome আবার খুললেই চেক করে নতুন নোটিশ থাকলে জানিয়ে দেবে।
- NU সাইট বন্ধ থাকলে বা পেজের গঠন বদলে গেলে আইকনে `!` দেখাবে,
  পপআপে কারণটি লেখা থাকবে।
- কোনো অ্যাকাউন্ট, পাসওয়ার্ড বা ব্যক্তিগত তথ্য লাগে না। শুধু NU পেজটি পড়ে।

## Test

```
node tests/test.js
```

আসল NU নোটিশের শিরোনাম দিয়ে ম্যাচার ও পার্সার পরীক্ষা করা আছে।

Made by Sajed Rahman
