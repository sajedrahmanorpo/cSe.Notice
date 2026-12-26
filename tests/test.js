"use strict";
// Run: node tests/test.js
// Titles below are real ones from nu.ac.bd/examination-notice.php
// (checked 26 Dec 2026), plus the postgraduate traps.

const assert = require("node:assert");
const { classify } = require("../matcher.js");
const { parseNotices } = require("../parser.js");

const CSE_TITLES = [
  "২০২৪ সালের বি.এসসি (অনার্স) ইন কম্পিউটার সায়েন্স এন্ড ইঞ্জিনিয়ারিং (CSE) দ্বিতীয় বর্ষ ৪র্থ সেমিস্টার পরীক্ষার উত্তরপত্র পুনঃমূল্যায়নের জন্য আবেদন সংক্রান্ত বিজ্ঞপ্তি।",
  "২০২৬ সালের বি.এসসি (অনার্স) ইন কম্পিউটার সায়েন্স এন্ড ইঞ্জিনিয়ারিং (CSE) প্রথম বর্ষ ১ম সেমিস্টার পরীক্ষার ফরম পূরণ সংক্রান্ত বিজ্ঞপ্তি।",
  "২০২৫ সালের বি.এসসি অনার্স ইন CSE, ECE, বিবিএ (প্রফেশনাল), THM, টিএসটি, থিয়েটার এন্ড মিডিয়া স্টাডিজ, অ্যারোনিক্যাল এন্ড এভিয়েশন সায়েন্স এবং বিবিএ ইন এভিয়েশন সায়েন্স প্রথম বর্ষ ১ম সেমিস্টার পরীক্ষার ফলাফল প্রকাশ সংক্রান্ত বিজ্ঞপ্তি।",
  "২০২৫ সালের বিবিএ (প্রফেশনাল), CSE, ECE, THM, AMT, KMT, FDT, TST ও বি.এড (অনার্স) দ্বিতীয় বর্ষ ৩য় সেমিস্টার পরীক্ষার কেন্দ্র তালিকা।",
];

const COLLECTIVE_TITLES = [
  "২০২৬ সালের সমন্বিত ১০ টি কোর্সের প্রথম বর্ষ ১ম সেমিস্টার পরীক্ষার ফরম পূরনের সময় বৃদ্ধি সংক্রান্ত বিজ্ঞপ্তি।",
  "২০২৫ সালের প্রফেশনাল সকল কোর্সের পরীক্ষায় অংশগ্রহণকারী পরীক্ষার্থীদের মধ্যে প্রতিবন্ধী পরীক্ষার্থীদের অতিরিক্ত ৩০ মিনিট সময় প্রাপ্যতা সংক্রান্ত বিজ্ঞপ্তি।",
  "২০২৫-২০২৬ শিক্ষাবর্ষে ১ম বর্ষ স্নাতক (সম্মান) প্রফেশনাল শ্রেণিতে দ্বৈত ভর্তি থাকা শিক্ষার্থীদের পূর্ববর্তী শিক্ষাবর্ষের ভর্তি বাতিল সংক্রান্ত জরুরি বিজ্ঞপ্তি।",
];

const REJECTED_TITLES = [
  // Other Professional Honours courses - Sajed wants CSE only.
  "২০২৪ সালের বিবিএ (প্রফেশনাল) চতুর্থ বর্ষ ৮ম সেমিস্টারের Viva and Defense on the Project Paper পরীক্ষা সংক্রান্ত বিজ্ঞপ্তি।",
  "২০২৪ সালের বি.এসসি (অনার্স) ইন ইলেকট্রনিক্স এন্ড কমিউনিকেশন ইঞ্জিনিয়ারিং (ECE) দ্বিতীয় বর্ষ ৪র্থ সেমিস্টার পরীক্ষার চূড়ান্ত ফলাফল প্রকাশ সংক্রান্ত বিজ্ঞপ্তি।",
  "২০২৫ সালের বি.এসসি (অনার্স) AMT, KMT, FDT ও বি.এড (অনার্স) ১ম বর্ষ ১ম সেমিস্টার পরীক্ষার ফলাফল প্রকাশ সংক্রান্ত বিজ্ঞপ্তি।",
  // Regular Honours / Degree / Masters.
  "২০২৫ সালের অনার্স ৪র্থ বর্ষ পরীক্ষার কেন্দ্র তালিকা।",
  "২০২৫ সালের অনার্স ১ম বর্ষ পরীক্ষার ফলাফল প্রকাশের বিজ্ঞপ্তি।",
  "২০২৫ সালের ডিগ্রী (পাস) ও সার্টিফিকেট কোর্স ৩য় বর্ষ পরীক্ষার কেন্দ্র তালিকা।",
  "২০২৪ সালের মাস্টার্স শেষপর্ব পরীক্ষার অনলাইনে ইনকোর্স নম্বর এন্ট্রি, ফরম পূরণ ও নিশ্চয়নের সময় বৃদ্ধি সংক্রান্ত বিজ্ঞপ্তি।",
  // Postgraduate traps that mention CSE / professional.
  "২০২৪ সালের মাস্টার্স ইন কম্পিউটার সায়েন্স এন্ড ইঞ্জিনিয়ারিং (MCSE) ১ম সেমিস্টার পরীক্ষার ফরম পূরণ সংক্রান্ত বিজ্ঞপ্তি।",
  "২০২৪ সালের এমবিএ (প্রফেশনাল) ১ম সেমিস্টার পরীক্ষার ফরম পূরণ সংক্রান্ত বিজ্ঞপ্তি।",
  "২০২৩ সালের মাস্টার্স ইন কম্পিউটার সায়েন্স এন্ড ইঞ্জিনিয়ারিং (MCSE) ২য় সেমিস্টার ব্যবহারিক ও মৌখিক পরীক্ষা সংক্রান্ত বিজ্ঞপ্তি।",
  // No course named - cannot know it is CSE, so stay silent.
  "পরীক্ষার ফরম পূরণ ও নিশ্চয়ন সংক্রান্ত জরুরি বিজ্ঞপ্তি।",
];

for (const title of CSE_TITLES) {
  assert.deepStrictEqual(classify(title, true), { match: true, kind: "cse" }, title);
  assert.deepStrictEqual(classify(title, false), { match: true, kind: "cse" }, title);
}
for (const title of COLLECTIVE_TITLES) {
  assert.deepStrictEqual(classify(title, true), { match: true, kind: "collective" }, title);
  assert.deepStrictEqual(classify(title, false), { match: false, kind: null }, title);
}
for (const title of REJECTED_TITLES) {
  assert.strictEqual(classify(title, true).match, false, title);
}

// Parser: table rows like the real page (Title | Post Date | Download).
const html = `
<table>
  <tr><th>Title</th><th>Post Date</th><th>Download</th></tr>
  <tr>
    <td>২০২৪ সালের বি.এসসি (অনার্স) ইন কম্পিউটার সায়েন্স এন্ড ইঞ্জিনিয়ারিং (CSE) দ্বিতীয় বর্ষ ৪র্থ সেমিস্টার পরীক্ষার বিজ্ঞপ্তি।</td>
    <td>December 11, 2026</td>
    <td><a href="/uploads/notices/cse-notice.pdf">Download</a></td>
  </tr>
  <tr>
    <td>২০২৫ সালের অনার্স ৪র্থ বর্ষ পরীক্ষার কেন্দ্র তালিকা।</td>
    <td>December 22, 2026</td>
    <td><a href="uploads/notices/honours-centre.pdf"><i class="fa fa-download"></i></a></td>
  </tr>
</table>`;

const notices = parseNotices(html, "https://www.nu.ac.bd/examination-notice.php");
assert.strictEqual(notices.length, 2);
assert.strictEqual(notices[0].date, "December 11, 2026");
assert.strictEqual(notices[0].link, "https://www.nu.ac.bd/uploads/notices/cse-notice.pdf");
assert.strictEqual(classify(notices[0].title, true).kind, "cse");
assert.strictEqual(classify(notices[1].title, true).match, false);
assert.ok(notices[0].id && notices[0].id !== notices[1].id);

console.log(
  `All tests passed: ${CSE_TITLES.length} CSE, ${COLLECTIVE_TITLES.length} collective, ` +
  `${REJECTED_TITLES.length} rejected, parser OK.`
);
