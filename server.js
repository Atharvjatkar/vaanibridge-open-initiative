'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const sarvamSuite = require('./sarvam-suite');

const DEFAULT_PORT = Number(process.env.PORT) || 3008;
const PUBLIC_DIR = path.join(__dirname, 'public');
const DEFAULT_DATA_FILE = path.join(__dirname, 'data', 'store.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

const SUPPORTED_LANGUAGES = [
  { code: 'hi-IN', name: 'Hindi', nativeName: 'हिन्दी', speaker: 'shubh_enhi_ads' },
  { code: 'ta-IN', name: 'Tamil', nativeName: 'தமிழ்', speaker: 'shubh_enhi_ads' },
  { code: 'te-IN', name: 'Telugu', nativeName: 'తెలుగు', speaker: 'shubh_enhi_ads' },
  { code: 'kn-IN', name: 'Kannada', nativeName: 'ಕನ್ನಡ', speaker: 'shubh_enhi_ads' },
  { code: 'mr-IN', name: 'Marathi', nativeName: 'मराठी', speaker: 'shubh_enhi_ads' },
  { code: 'bn-IN', name: 'Bengali', nativeName: 'বাংলা', speaker: 'roopa_bn_conversational' }
];

const LANGUAGE_MAP = new Map(SUPPORTED_LANGUAGES.map((lang) => [lang.code, lang]));

const SAMPLE_DOCUMENTS = [
  {
    id: 'municipal-water-notice',
    title: 'Municipal Water & Property Arrears Notice',
    category: 'Municipal Notice',
    text: 'NOTICE OF ARREARS AND PROPOSED DISCONNECTION: Pursuant to Section 142(3) of the Municipal Corporation Act, Assessment No. MC-4092-B has accrued overdue water and sewerage charges totaling Rs. 6,450/- for the billing cycle Q3-Q4. Failure to remit the outstanding balance on or before 15 May 2026 via the civic e-portal or Ward Office Counter No. 4 shall result in an automatic 12% per annum penalty surcharge and suspension of metered water supply without further show-cause notice. Objections, if any, must be filed with supporting receipts within 7 working days.'
  },
  {
    id: 'residential-lease-addendum',
    title: 'Residential Lease Renewal & Security Deposit Clause',
    category: 'Rental / Housing',
    text: 'ADDENDUM TO LEAVE AND LICENSE AGREEMENT: Notwithstanding Clause 8 of the principal agreement, the Licensee agrees to an 8% annual escalation of monthly compensation from Rs. 22,000 to Rs. 23,760 effective 01 June 2026. The refundable security deposit of Rs. 80,000 shall remain held in escrow and may be forfeited pro-rata for unrectified wear beyond normal depreciation or failure to serve 60 days prior written notice of vacating.'
  },
  {
    id: 'hospital-discharge-claim',
    title: 'Hospital Discharge & Cashless Insurance Co-Pay Memo',
    category: 'Healthcare / Insurance',
    text: 'PRE-AUTHORIZATION & DISCHARGE SUMMARY: Patient ID HOSP-7721 is cleared for discharge on 22 April 2026. Under TPA policy terms, non-payable consumables and room-rent differential amounting to Rs. 14,200 must be settled prior to release of final itemized invoices. Follow-up pathology review and prescription titration are scheduled within 5 days; reimbursement claims for post-hospitalization diagnostics must be submitted within 30 days of discharge.'
  },
  {
    id: 'bank-kyc-lien-alert',
    title: 'Bank Re-KYC & Temporary Account Freeze Advisory',
    category: 'Banking / KYC',
    text: 'STATUTORY RE-KYC COMPLIANCE NOTICE: Under RBI Master Direction on KYC, your Savings Account ending 4819 requires mandatory biometric e-KYC or submission of an officially valid document (OVD) on or before 30 May 2026. Non-compliance will trigger a debit-freeze (partial lien) restricting UPI, NEFT, and ATM withdrawals until verification is completed at your home branch or via Video KYC.'
  }
];

const JARGON_DICTIONARY = [
  {
    term: 'arrears',
    pattern: /\barrear(s)?\b/i,
    plain: 'Unpaid overdue bills from earlier billing periods.'
  },
  {
    term: 'show-cause notice',
    pattern: /\bshow-cause\b/i,
    plain: 'A formal warning asking you to explain why a penalty or action should not be taken.'
  },
  {
    term: 'per annum',
    pattern: /\bper annum\b/i,
    plain: 'Calculated on a yearly (annual) basis.'
  },
  {
    term: 'notwithstanding',
    pattern: /\bnotwithstanding\b/i,
    plain: 'Despite or regardless of what was written in an earlier clause.'
  },
  {
    term: 'escalation',
    pattern: /\bescalation\b/i,
    plain: 'A scheduled increase in rent or fee.'
  },
  {
    term: 'escrow',
    pattern: /\bescrow\b/i,
    plain: 'Money held safely until specific agreement conditions are met.'
  },
  {
    term: 'pro-rata',
    pattern: /\bpro-rata\b/i,
    plain: 'Calculated proportionally based on exact days, usage, or share.'
  },
  {
    term: 'co-pay / non-payable consumables',
    pattern: /\b(non-payable|consumables|differential)\b/i,
    plain: 'Hospital items (like gloves, kits, or higher room rent) that insurance does not cover and the patient pays out of pocket.'
  },
  {
    term: 'debit-freeze / lien',
    pattern: /\b(debit-freeze|lien)\b/i,
    plain: 'A temporary block on withdrawing or transferring money from your account until compliance is updated.'
  },
  {
    term: 'OVD (Officially Valid Document)',
    pattern: /\b(OVD|officially valid document)\b/i,
    plain: 'Government ID such as Aadhaar, Passport, Voter ID, or Driving Licence.'
  }
];

const LOCALIZED_TEMPLATES = {
  'hi-IN': {
    intro: 'सरल सारांश',
    categoryLabels: {
      'Municipal Notice': 'नगर निगम / उपयोगिता सूचना',
      'Rental / Housing': 'किराया और आवास समझौता',
      'Healthcare / Insurance': 'अस्पताल और बीमा सूचना',
      'Banking / KYC': 'बैंक और केवाईसी सूचना',
      'General Civic Document': 'नागरिक दस्तावेज़'
    },
    urgencyLabels: {
      High: 'तत्काल ध्यान आवश्यक',
      Medium: 'समयबद्ध कार्रवाई आवश्यक',
      Low: 'सामान्य समीक्षा'
    },
    summarySentence: (categoryLabel, urgencyLabel, amountsText, datesText) =>
      `${categoryLabel} (${urgencyLabel}): यह दस्तावेज़ आपसे स्पष्ट कार्रवाई की मांग करता है। ${amountsText ? `उल्लिखित राशि: ${amountsText}। ` : ''}${datesText ? `महत्वपूर्ण तिथि: ${datesText}। ` : ''}जुर्माना या सेवा बाधा से बचने के लिए नीचे दिए गए कदम समय पर पूरे करें।`,
    checklistMap: {
      pay: (amt, date) => `अतिरिक्त शुल्क से बचने के लिए ${date || 'नियत तिथि'} से पहले ${amt || 'देय राशि'} का भुगतान करें।`,
      verify: () => 'भुगतान रसीद, संदर्भ संख्या और मूल दस्तावेज़ की एक प्रति सुरक्षित रखें।',
      submit: (date) => `यदि कोई आपत्ति या दस्तावेज़ जमा करना है, तो ${date || 'निर्धारित समय'} तक संबंधित कार्यालय या पोर्टल पर भेजें।`,
      followUp: () => 'कार्रवाई पूरी होने के बाद आधिकारिक पुष्टिकरण (SMS या ईमेल रसीद) की जांच करें।'
    },
    speechIntro: 'नमस्ते। वाणीब्रिज में आपका स्वागत है। आपके दस्तावेज़ का सरल सारांश इस प्रकार है:'
  },
  'ta-IN': {
    intro: 'எளிய சுருக்கம்',
    categoryLabels: {
      'Municipal Notice': 'நகராட்சி / சேவை அறிவிப்பு',
      'Rental / Housing': 'வாடகை மற்றும் வீட்டு ஒப்பந்தம்',
      'Healthcare / Insurance': 'மருத்துவமனை மற்றும் காப்பீட்டு அறிவிப்பு',
      'Banking / KYC': 'வங்கி மற்றும் KYC அறிவிப்பு',
      'General Civic Document': 'பொது ஆவணம்'
    },
    urgencyLabels: {
      High: 'உடனடி கவனம் தேவை',
      Medium: 'குறிப்பிட்ட காலத்திற்குள் நடவடிக்கை தேவை',
      Low: 'பொதுவான தகவல்'
    },
    summarySentence: (categoryLabel, urgencyLabel, amountsText, datesText) =>
      `${categoryLabel} (${urgencyLabel}): இந்த ஆவணம் முக்கியமான நடவடிக்கையைக் கோருகிறது. ${amountsText ? `குறிப்பிடப்பட்ட தொகை: ${amountsText}. ` : ''}${datesText ? `முக்கிய தேதி: ${datesText}. ` : ''}அபராதம் அல்லது சேவைத் தடையைத் தவிர்க்க கீழே உள்ள படிகளைப் பின்பற்றவும்.`,
    checklistMap: {
      pay: (amt, date) => `கூடுதல் கட்டணத்தைத் தவிர்க்க ${date || 'கடைசி தேதி'}க்குள் ${amt || 'பாக்கித் தொகை'} செலுத்தவும்.`,
      verify: () => 'கட்டண ரசீது மற்றும் குறிப்பு எண்ணை பாதுகாப்பாக சேமிக்கவும்.',
      submit: (date) => `மறுப்பு அல்லது ஆவணங்கள் இருந்தால் ${date || 'காலக்கெடு'}க்குள் அலுவலகத்தில் அல்லது இணையதளத்தில் சமர்ப்பிக்கவும்.`,
      followUp: () => 'செயல்முறை முடிந்ததும் உறுதிப்படுத்தல் செய்தி வந்ததா எனச் சரிபார்க்கவும்.'
    },
    speechIntro: 'வணக்கம். வாணிபிரிட்ஜ் வழங்கும் உங்கள் ஆவணத்தின் எளிய விளக்கம்:'
  },
  'te-IN': {
    intro: 'సులభ సారాంశం',
    categoryLabels: {
      'Municipal Notice': 'మున్సిపల్ / బిల్లు నోటీసు',
      'Rental / Housing': 'అద్దె మరియు గృహ ఒప్పందం',
      'Healthcare / Insurance': 'ఆసుపత్రి మరియు బీమా నోటీసు',
      'Banking / KYC': 'బ్యాంక్ మరియు KYC నోటీసు',
      'General Civic Document': 'పౌర పత్రం'
    },
    urgencyLabels: {
      High: 'తక్షణ చర్య అవసరం',
      Medium: 'సమయానికి చర్య తీసుకోవాలి',
      Low: 'సాధారణ సమాచారం'
    },
    summarySentence: (categoryLabel, urgencyLabel, amountsText, datesText) =>
      `${categoryLabel} (${urgencyLabel}): ఈ పత్రం ప్రకారం మీరు తగిన చర్య తీసుకోవాలి. ${amountsText ? `పేర్కొన్న మొత్తం: ${amountsText}. ` : ''}${datesText ? `ముఖ్య తేదీ: ${datesText}. ` : ''}జరిమానా లేదా సేవా అంతరాయం లేకుండా క్రింది దశలను పూర్తి చేయండి.`,
    checklistMap: {
      pay: (amt, date) => `అదనపు రుసుము నివారించడానికి ${date || 'గడువు తేదీ'} లోపు ${amt || 'బకాయి మొత్తం'} చెల్లించండి.`,
      verify: () => 'చెల్లింపు రసీదు మరియు రిఫరెన్స్ నంబర్‌ను భద్రపరచండి.',
      submit: (date) => `అభ్యంతరం లేదా పత్రాలు ఉంటే ${date || 'నిర్దేశిత సమయం'} లోపు సంబంధిత కార్యాలయంలో సమర్పించండి.`,
      followUp: () => 'పూర్తయిన తర్వాత అధికారిక నిర్ధారణ సందేశాన్ని పరిశీలించండి.'
    },
    speechIntro: 'నమస్కారం. వాణిబ్రిడ్జ్ ద్వారా మీ పత్రం యొక్క సులభమైన సారాంశం:'
  },
  'kn-IN': {
    intro: 'ಸರಳ ಸಾರಾಂಶ',
    categoryLabels: {
      'Municipal Notice': 'ನಗರಸಭೆ / ಸೇವಾ ನೋಟಿಸ್',
      'Rental / Housing': 'ಬಾಡಿಗೆ ಮತ್ತು ವಸತಿ ಒಪ್ಪಂದ',
      'Healthcare / Insurance': 'ಆಸ್ಪತ್ರೆ ಮತ್ತು ವಿಮಾ ಸೂಚನೆ',
      'Banking / KYC': 'ಬ್ಯಾಂಕ್ ಮತ್ತು KYC ಸೂಚನೆ',
      'General Civic Document': 'ನಾಗರಿಕ ದಾಖಲೆ'
    },
    urgencyLabels: {
      High: 'ತಕ್ಷಣದ ಗಮನ ಅಗತ್ಯ',
      Medium: 'ನಿಗದಿತ ಸಮಯದ ಕ್ರಮ ಅಗತ್ಯ',
      Low: 'ಸಾಮಾನ್ಯ ಪರಿಶೀಲನೆ'
    },
    summarySentence: (categoryLabel, urgencyLabel, amountsText, datesText) =>
      `${categoryLabel} (${urgencyLabel}): ಈ ದಾಖಲೆಯು ಸ್ಪಷ್ಟ ಕ್ರಮವನ್ನು ಕೇಳುತ್ತದೆ. ${amountsText ? `ನಮೂದಿಸಿದ ಮೊತ್ತ: ${amountsText}. ` : ''}${datesText ? `ಪ್ರಮುಖ ದಿನಾಂಕ: ${datesText}. ` : ''}ದಂಡ ಅಥವಾ ಸೇವಾ ವ್ಯತ್ಯಯ ತಪ್ಪಿಸಲು ಕೆಳಗಿನ ಹಂತಗಳನ್ನು ಅನುಸರಿಸಿ.`,
    checklistMap: {
      pay: (amt, date) => `ಹೆಚ್ಚುವರಿ ಶುಲ್ಕ ತಪ್ಪಿಸಲು ${date || 'ಕೊನೆಯ ದಿನಾಂಕ'} ಒಳಗೆ ${amt || 'ಬಾಕಿ ಮೊತ್ತ'} ಪಾವತಿಸಿ.`,
      verify: () => 'ಪಾವತಿ ರಸೀದಿ ಮತ್ತು ಉಲ್ಲೇಖ ಸಂಖ್ಯೆಯನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಇರಿಸಿ.',
      submit: (date) => `ಆಕ್ಷೇಪಣೆ ಅಥವಾ ದಾಖಲೆಗಳಿದ್ದರೆ ${date || 'ನಿಗದಿತ ಅವಧಿ'} ಒಳಗೆ ಸಲ್ಲಿಸಿ.`,
      followUp: () => 'ಪ್ರಕ್ರಿಯೆ ಪೂರ್ಣಗೊಂಡ ನಂತರ ಅಧಿಕೃತ ದೃಢೀಕರಣ ಸಂದೇಶವನ್ನು ಪರಿಶೀಲಿಸಿ.'
    },
    speechIntro: 'ನಮಸ್ಕಾರ. ವಾಣಿಬ್ರಿಡ್ಜ್‌ನಿಂದ ನಿಮ್ಮ ದಾಖಲೆಯ ಸರಳ ವಿವರಣೆ:'
  },
  'mr-IN': {
    intro: 'सोपा सारांश',
    categoryLabels: {
      'Municipal Notice': 'महापालिका / सेवा सूचना',
      'Rental / Housing': 'भाडे आणि घर करार',
      'Healthcare / Insurance': 'रुग्णालय आणि विमा सूचना',
      'Banking / KYC': 'बँक आणि KYC सूचना',
      'General Civic Document': 'नागरी दस्तऐवज'
    },
    urgencyLabels: {
      High: 'तातडीची कारवाई आवश्यक',
      Medium: 'वेळेवर कारवाई आवश्यक',
      Low: 'सामान्य माहिती'
    },
    summarySentence: (categoryLabel, urgencyLabel, amountsText, datesText) =>
      `${categoryLabel} (${urgencyLabel}): या कागदपत्रासाठी वेळेवर पावले उचलणे गरजेचे आहे. ${amountsText ? `नमूद रक्कम: ${amountsText}. ` : ''}${datesText ? `महत्त्वाची तारीख: ${datesText}. ` : ''}दंड किंवा सेवा खंडित होणे टाळण्यासाठी खालील पायऱ्या पूर्ण करा.`,
    checklistMap: {
      pay: (amt, date) => `अतिरिक्त शुल्क टाळण्यासाठी ${date || 'अंतिम तारखे'}पूर्वी ${amt || 'देय रक्कम'} भरा.`,
      verify: () => 'पेमेंट पावती आणि संदर्भ क्रमांक जपून ठेवा.',
      submit: (date) => `आक्षेप किंवा कागदपत्रे असल्यास ${date || 'मुदती'}पूर्वी संबंधित कार्यालयात सादर करा.`,
      followUp: () => 'प्रक्रिया पूर्ण झाल्यावर अधिकृत पुष्टीकरण संदेश तपासा.'
    },
    speechIntro: 'नमस्कार. वाणीब्रिजतर्फे तुमच्या कागदपत्राचा सोपा सारांश:'
  },
  'bn-IN': {
    intro: 'সহজ সারসংক্ষেপ',
    categoryLabels: {
      'Municipal Notice': 'পৌরসভা / পরিষেবা নোটিশ',
      'Rental / Housing': 'ভাড়া ও আবাসন চুক্তি',
      'Healthcare / Insurance': 'হাসপাতাল ও বীমা তথ্য',
      'Banking / KYC': 'ব্যাংক ও KYC বিজ্ঞপ্তি',
      'General Civic Document': 'নাগরিক নথি'
    },
    urgencyLabels: {
      High: 'জরুরি পদক্ষেপ প্রয়োজন',
      Medium: 'সময়মতো পদক্ষেপ প্রয়োজন',
      Low: 'সাধারণ পর্যালোচনা'
    },
    summarySentence: (categoryLabel, urgencyLabel, amountsText, datesText) =>
      `${categoryLabel} (${urgencyLabel}): এই নথি অনুযায়ী আপনার দ্রুত পদক্ষেপ নেওয়া প্রয়োজন। ${amountsText ? `উল্লিখিত অর্থ: ${amountsText}। ` : ''}${datesText ? `গুরুত্বপূর্ণ তারিখ: ${datesText}। ` : ''}জরিমানা বা পরিষেবা বন্ধ হওয়া এড়াতে নিচের ধাপগুলো অনুসরণ করুন।`,
    checklistMap: {
      pay: (amt, date) => `অতিরিক্ত জরিমানা এড়াতে ${date || 'নির্ধারিত তারিখের'} আগে ${amt || 'বকেয়া অর্থ'} পরিশোধ করুন।`,
      verify: () => 'পেমেন্ট রসিদ এবং রেফারেন্স নম্বর নিরাপদে সংরক্ষণ করুন।',
      submit: (date) => `কোনো আপত্তি বা নথি জমা দেওয়ার থাকলে ${date || 'সময়সীমার'} মধ্যে অফিসে বা পোর্টালে জমা দিন।`,
      followUp: () => 'কাজ সম্পন্ন হলে অফিসিয়াল কনফার্মেশন মেসেজ যাচাই করুন।'
    },
    speechIntro: 'নমস্কার। বাণীব্রিজে আপনাকে স্বাগত। আপনার নথির সহজ সারসংক্ষেপ:'
  }
};

function inferCategory(text, explicitCategory) {
  if (explicitCategory && explicitCategory.trim()) {
    return explicitCategory.trim();
  }
  if (/municipal|water|sewerage|property tax|ward office/i.test(text)) return 'Municipal Notice';
  if (/lease|license|tenant|licensee|deposit|rent|vacating/i.test(text)) return 'Rental / Housing';
  if (/patient|discharge|hospital|tpa|insurance|pathology|reimbursement/i.test(text)) return 'Healthcare / Insurance';
  if (/kyc|rbi|bank|account|debit-freeze|lien|upi|neft/i.test(text)) return 'Banking / KYC';
  return 'General Civic Document';
}

function extractKeyFacts(text) {
  const amounts = Array.from(
    new Set(
      (text.match(/(?:Rs\.?|INR|₹)\s?[\d,]+(?:\.\d{1,2})?(?:\/-)?/gi) || []).map((s) => s.trim())
    )
  );

  const dates = Array.from(
    new Set(
      (
        text.match(
          /\b\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}\b|\b\d+\s+(?:working\s+)?days\b/gi
        ) || []
      ).map((s) => s.trim())
    )
  );

  const references = Array.from(
    new Set(
      (
        text.match(
          /\b(?:Section\s+\d+(?:\(\d+\))?|Clause\s+\d+|[A-Z]{2,5}-\d{3,6}(?:-[A-Z0-9]+)?|ending\s+\d{4})\b/gi
        ) || []
      ).map((s) => s.trim())
    )
  );

  let urgency = 'Medium';
  if (/disconnection|suspension|forfeited|debit-freeze|lien|penalty|without further/i.test(text)) {
    urgency = 'High';
  } else if (!dates.length && !amounts.length) {
    urgency = 'Low';
  }

  return { amounts, dates, references, urgency };
}

function extractJargon(text) {
  const found = JARGON_DICTIONARY.filter((entry) => entry.pattern.test(text)).map((entry) => ({
    term: entry.term,
    plain: entry.plain
  }));
  if (found.length === 0) {
    return [
      {
        term: 'Official Notice Clauses',
        plain: 'Formal wording used to state deadlines, rights, and consequences clearly.'
      }
    ];
  }
  return found;
}

function buildSimulatedAnalysis(text, { title, category, targetLanguage }) {
  const resolvedCategory = inferCategory(text, category);
  const keyFacts = extractKeyFacts(text);
  const jargon = extractJargon(text);
  const lang = LANGUAGE_MAP.get(targetLanguage) || SUPPORTED_LANGUAGES[0];
  const tpl = LOCALIZED_TEMPLATES[lang.code] || LOCALIZED_TEMPLATES['hi-IN'];

  const firstAmount = keyFacts.amounts[0] || '';
  const firstDate = keyFacts.dates[0] || '';

  let plainSummary = `This ${resolvedCategory.toLowerCase()} requires timely action.`;
  if (resolvedCategory === 'Municipal Notice') {
    plainSummary = `Your municipal bill has overdue charges${firstAmount ? ` of ${firstAmount}` : ''}. Pay${firstDate ? ` by ${firstDate}` : ' soon'} or submit proof if you already paid, to avoid a penalty or service cut-off.`;
  } else if (resolvedCategory === 'Rental / Housing') {
    plainSummary = `This rental update changes the payment or deposit terms${firstAmount ? ` (involving ${firstAmount})` : ''}. Review the notice period and renewal dates${firstDate ? ` starting ${firstDate}` : ''} before signing.`;
  } else if (resolvedCategory === 'Healthcare / Insurance') {
    plainSummary = `This hospital summary explains out-of-pocket charges${firstAmount ? ` (${firstAmount})` : ''} not covered by insurance, along with follow-up and reimbursement deadlines${firstDate ? ` (${firstDate})` : ''}.`;
  } else if (resolvedCategory === 'Banking / KYC') {
    plainSummary = `Your bank needs updated identity verification (Re-KYC)${firstDate ? ` by ${firstDate}` : ''}. If not completed, outgoing transfers and ATM/UPI withdrawals may be temporarily paused.`;
  } else {
    plainSummary = `This document outlines specific obligations${firstAmount ? ` involving ${firstAmount}` : ''}${firstDate ? ` with deadlines around ${firstDate}` : ''}. Review each action item below and keep copies of any submissions.`;
  }

  const rawChecklist = [];
  if (keyFacts.amounts.length > 0) {
    rawChecklist.push({
      key: 'pay',
      en: `Settle or verify ${keyFacts.amounts.join(', ')} before ${firstDate || 'the stated due date'}.`
    });
  } else {
    rawChecklist.push({
      key: 'verify',
      en: 'Keep copies of your ID, account/reference numbers, and existing receipts ready.'
    });
  }

  rawChecklist.push({
    key: 'submit',
    en: `Submit required forms, KYC, or written objections${firstDate ? ` before ${firstDate}` : ''} through the official portal or counter.`
  });

  if (keyFacts.amounts.length > 0) {
    rawChecklist.push({
      key: 'verify',
      en: 'Download or save the stamped payment receipt and transaction reference number.'
    });
  }

  rawChecklist.push({
    key: 'followUp',
    en: 'Confirm official acknowledgement via SMS, email, or portal status within 48 hours.'
  });

  const localizedCategory = tpl.categoryLabels[resolvedCategory] || resolvedCategory;
  const localizedUrgency = tpl.urgencyLabels[keyFacts.urgency] || keyFacts.urgency;

  const translatedSummary = tpl.summarySentence(
    localizedCategory,
    localizedUrgency,
    keyFacts.amounts.join(', '),
    keyFacts.dates.join(', ')
  );

  const checklist = rawChecklist.map((item, idx) => ({
    id: `step-${idx + 1}`,
    text: item.en,
    translatedText: tpl.checklistMap[item.key](firstAmount, firstDate),
    done: false
  }));

  const speechScript = `${tpl.speechIntro} ${translatedSummary} ${checklist
    .map((step, idx) => `${idx + 1}. ${step.translatedText}`)
    .join(' ')}`;

  return {
    title: (title && title.trim()) || `${resolvedCategory} Breakdown`,
    category: resolvedCategory,
    targetLanguage: lang.code,
    targetLanguageName: lang.name,
    targetLanguageNative: lang.nativeName,
    plainSummary,
    translatedSummary,
    keyFacts,
    jargon,
    checklist,
    speechScript,
    audioBase64: null,
    audioMimeType: null,
    mode: 'simulation',
    sarvamProductsUsed: ['Sarvam-M (Simulated)', 'Mayura Translate (Simulated)', 'Bulbul TTS (Script Preview)']
  };
}

function safeJsonParse(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function extractChatJson(content) {
  if (!content || typeof content !== 'string') return null;
  const direct = safeJsonParse(content.trim());
  if (direct) return direct;
  const match = content.match(/\{[\s\S]*\}/);
  return match ? safeJsonParse(match[0]) : null;
}

async function callSarvamLive({ text, title, category, targetLanguage, speaker, apiKey, fetchImpl }) {
  const lang = LANGUAGE_MAP.get(targetLanguage) || SUPPORTED_LANGUAGES[0];
  const resolvedCategory = inferCategory(text, category);
  const headers = {
    'Content-Type': 'application/json',
    'api-subscription-key': apiKey,
    Authorization: `Bearer ${apiKey}`
  };

  // 1. Sarvam-M: Plain-language civic decomposition
  const chatRes = await fetchImpl('https://api.sarvam.ai/v1/chat/completions', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: 'sarvam-105b',
      reasoning_effort: 'low',
      temperature: 0.2,
      messages: [
        {
          role: 'system',
          content:
            'You are VaaniBridge, a civic & legal form simplifier for Indian citizens. Return STRICT JSON only with keys: title (string), category (string), plainSummary (2-3 simple English sentences), urgency ("High"|"Medium"|"Low"), amounts (string[]), dates (string[]), references (string[]), jargon (array of {term, plain}), checklist (array of 3-5 concise action strings).'
        },
        {
          role: 'user',
          content: `Document title: ${title || 'Civic Notice'}\nCategory hint: ${resolvedCategory}\nDocument text:\n${text}`
        }
      ]
    })
  });

  if (!chatRes.ok) {
    const errBody = await chatRes.text().catch(() => '');
    throw new Error(`Sarvam-M error (${chatRes.status}): ${errBody || chatRes.statusText}`);
  }

  const chatJson = await chatRes.json();
  const assistantContent = chatJson?.choices?.[0]?.message?.content || '';
  const parsed = extractChatJson(assistantContent) || {};

  const fallbackFacts = extractKeyFacts(text);
  const plainSummary =
    typeof parsed.plainSummary === 'string' && parsed.plainSummary.trim()
      ? parsed.plainSummary.trim()
      : buildSimulatedAnalysis(text, { title, category, targetLanguage }).plainSummary;

  const rawChecklistStrings =
    Array.isArray(parsed.checklist) && parsed.checklist.length > 0
      ? parsed.checklist.map((item) => String(item))
      : buildSimulatedAnalysis(text, { title, category, targetLanguage }).checklist.map((c) => c.text);

  // 2. Mayura / Sarvam Translate: Translate summary + checklist items (auto-fallback to sarvam-translate:v1)
  const translateText = async (input) => {
    const attempt = async (modelName) => {
      const payload = {
        input,
        source_language_code: 'en-IN',
        target_language_code: lang.code,
        model: modelName
      };
      if (modelName === 'mayura:v1') payload.mode = 'formal';
      const trRes = await fetchImpl('https://api.sarvam.ai/translate', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });
      return trRes;
    };

    let trRes = await attempt('mayura:v1');
    if (!trRes.ok) {
      trRes = await attempt('sarvam-translate:v1');
    }
    if (!trRes.ok) {
      const errBody = await trRes.text().catch(() => '');
      throw new Error(`Translate error (${trRes.status}): ${errBody || trRes.statusText}`);
    }
    const trJson = await trRes.json();
    return trJson.translated_text || input;
  };

  const translatedSummary = await translateText(plainSummary);
  const translatedSteps = await Promise.all(rawChecklistStrings.map((step) => translateText(step)));

  const checklist = rawChecklistStrings.map((step, idx) => ({
    id: `step-${idx + 1}`,
    text: step,
    translatedText: translatedSteps[idx] || step,
    done: false
  }));

  const speechScript = `${translatedSummary} ${translatedSteps
    .map((step, idx) => `${idx + 1}. ${step}`)
    .join(' ')}`;

  // 3. Bulbul TTS: Synthesize audio for the translated summary
  let audioBase64 = null;
  let audioMimeType = null;
  const ttsInput = speechScript.slice(0, 480);

  try {
    const ttsRes = await fetchImpl('https://api.sarvam.ai/text-to-speech', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        text: ttsInput,
        language_code: lang.code,
        speaker: speaker || lang.speaker || 'shubh_enhi_ads',
        model: 'bulbul:v4-flash',
        enable_preprocessing: true
      })
    });

    if (ttsRes.ok) {
      const ttsJson = await ttsRes.json();
      if (Array.isArray(ttsJson.audios) && ttsJson.audios[0]) {
        audioBase64 = ttsJson.audios[0];
        audioMimeType = 'audio/wav';
      }
    }
  } catch {
    // Non-fatal: return speechScript even if TTS fails transiently
  }

  return {
    title: (parsed.title && String(parsed.title).trim()) || (title && title.trim()) || `${resolvedCategory} Breakdown`,
    category: (parsed.category && String(parsed.category).trim()) || resolvedCategory,
    targetLanguage: lang.code,
    targetLanguageName: lang.name,
    targetLanguageNative: lang.nativeName,
    plainSummary,
    translatedSummary,
    keyFacts: {
      amounts: Array.isArray(parsed.amounts) && parsed.amounts.length ? parsed.amounts : fallbackFacts.amounts,
      dates: Array.isArray(parsed.dates) && parsed.dates.length ? parsed.dates : fallbackFacts.dates,
      references:
        Array.isArray(parsed.references) && parsed.references.length ? parsed.references : fallbackFacts.references,
      urgency: ['High', 'Medium', 'Low'].includes(parsed.urgency) ? parsed.urgency : fallbackFacts.urgency
    },
    jargon: Array.isArray(parsed.jargon) && parsed.jargon.length ? parsed.jargon : extractJargon(text),
    checklist,
    speechScript,
    audioBase64,
    audioMimeType,
    mode: 'live',
    sarvamProductsUsed: audioBase64
      ? ['Sarvam-M', 'Mayura Translate', 'Bulbul TTS']
      : ['Sarvam-M', 'Mayura Translate']
  };
}

function readStore(dataFile) {
  try {
    if (!fs.existsSync(dataFile)) {
      return { documents: [] };
    }
    const raw = fs.readFileSync(dataFile, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed.documents) ? parsed : { documents: [] };
  } catch {
    return { documents: [] };
  }
}

function writeStore(dataFile, store) {
  fs.mkdirSync(path.dirname(dataFile), { recursive: true });
  fs.writeFileSync(dataFile, JSON.stringify(store, null, 2), 'utf8');
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > 1024 * 1024) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(reqPath, res) {
  const cleanPath = reqPath === '/' ? '/index.html' : reqPath;
  const normalized = path.normalize(cleanPath).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(PUBLIC_DIR, normalized);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }

  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        sendJson(res, 404, { error: 'Not found' });
      } else {
        sendJson(res, 500, { error: 'Failed to read static asset' });
      }
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Content-Length': content.length
    });
    res.end(content);
  });
}

function createServer(options = {}) {
  const dataFile = options.dataFile || process.env.DATA_FILE || DEFAULT_DATA_FILE;
  const apiKey = options.apiKey !== undefined ? options.apiKey : process.env.SARVAM_API_KEY || '';
  const fetchImpl = options.fetchImpl || globalThis.fetch;

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://localhost');
    const pathname = url.pathname;

    try {
      if (
        await sarvamSuite.handleSarvamRoutes(req, res, pathname, (req.method || 'GET').toUpperCase(), {
          apiKey,
          fetchImpl,
          appName: 'VaaniBridge',
          appRole: 'multilingual civic, legal & banking notice simplifier',
        })
      ) {
        return;
      }

      if (req.method === 'GET' && pathname === '/api/health') {
        sendJson(res, 200, {
          status: 'ok',
          project: 'VaaniBridge',
          track: 'Track 8 - Open Initiative',
          mode: apiKey ? 'live' : 'simulation',
          supportedLanguages: SUPPORTED_LANGUAGES,
          timestamp: new Date().toISOString()
        });
        return;
      }

      if (req.method === 'GET' && pathname === '/api/languages') {
        sendJson(res, 200, { languages: SUPPORTED_LANGUAGES });
        return;
      }

      if (req.method === 'GET' && pathname === '/api/samples') {
        sendJson(res, 200, { samples: SAMPLE_DOCUMENTS });
        return;
      }

      if (req.method === 'GET' && pathname === '/api/history') {
        const store = readStore(dataFile);
        sendJson(res, 200, { documents: store.documents });
        return;
      }

      if (req.method === 'POST' && pathname === '/api/ask') {
        const body = await readJsonBody(req);
        const question = typeof body.question === 'string' ? body.question.trim() : '';
        const documentText = typeof body.documentText === 'string' ? body.documentText.trim() : '';
        const targetLanguage = typeof body.targetLanguage === 'string' ? body.targetLanguage : 'hi-IN';
        if (!question || !documentText) {
          sendJson(res, 400, { error: 'question and documentText are required.' });
          return;
        }
        const fallbackAns = `Based on this notice: follow the action checklist in order, note any deadlines/amounts highlighted above, and keep your reference number ready when contacting the issuing office.`;
        if (!apiKey) {
          sendJson(res, 200, { provider: 'simulated', answer: fallbackAns, translatedAnswer: null });
          return;
        }
        try {
          const chat = await sarvamSuite.chatCompletion({
            apiKey,
            fetchImpl,
            model: 'sarvam-105b-conversations',
            temperature: 0.3,
            maxTokens: 320,
            messages: [
              {
                role: 'system',
                content: 'You are VaaniBridge, helping Indian citizens understand official notices in plain, accurate, reassuring terms in 2-3 sentences.'
              },
              {
                role: 'user',
                content: `Notice:\n${documentText.slice(0, 1500)}\n\nCitizen question: ${question}`
              }
            ]
          });
          const answer = chat.content || fallbackAns;
          let translatedAnswer = null;
          if (targetLanguage && targetLanguage !== 'en-IN') {
            try {
              const tr = await sarvamSuite.translateText({
                apiKey,
                fetchImpl,
                input: answer,
                sourceLanguageCode: 'en-IN',
                targetLanguageCode: targetLanguage
              });
              translatedAnswer = tr.translatedText || null;
            } catch {
              translatedAnswer = null;
            }
          }
          sendJson(res, 200, { provider: 'sarvam', answer, translatedAnswer });
        } catch {
          sendJson(res, 200, { provider: 'simulated', answer: fallbackAns, translatedAnswer: null });
        }
        return;
      }

      if (req.method === 'POST' && pathname === '/api/simplify') {
        const body = await readJsonBody(req);
        const text = typeof body.text === 'string' ? body.text.trim() : '';
        const targetLanguage = typeof body.targetLanguage === 'string' ? body.targetLanguage : 'hi-IN';

        if (!text) {
          sendJson(res, 400, { error: 'Please provide document text to simplify.' });
          return;
        }

        if (!LANGUAGE_MAP.has(targetLanguage)) {
          sendJson(res, 400, {
            error: `Unsupported targetLanguage "${targetLanguage}". Supported: ${SUPPORTED_LANGUAGES.map((l) => l.code).join(', ')}`
          });
          return;
        }

        let result;
        if (apiKey) {
          result = await callSarvamLive({
            text,
            title: body.title,
            category: body.category,
            targetLanguage,
            speaker: body.speaker,
            apiKey,
            fetchImpl
          });
        } else {
          result = buildSimulatedAnalysis(text, {
            title: body.title,
            category: body.category,
            targetLanguage
          });
        }

        const record = {
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
          originalText: text,
          ...result
        };

        if (body.save !== false) {
          const store = readStore(dataFile);
          store.documents.unshift(record);
          store.documents = store.documents.slice(0, 50);
          writeStore(dataFile, store);
        }

        sendJson(res, 201, { document: record });
        return;
      }

      const patchMatch = pathname.match(/^\/api\/history\/([^/]+)$/);
      if (req.method === 'PATCH' && patchMatch) {
        const id = decodeURIComponent(patchMatch[1]);
        const body = await readJsonBody(req);
        const store = readStore(dataFile);
        const doc = store.documents.find((item) => item.id === id);

        if (!doc) {
          sendJson(res, 404, { error: 'Saved document not found.' });
          return;
        }

        if (typeof body.stepId === 'string') {
          const step = (doc.checklist || []).find((c) => c.id === body.stepId);
          if (!step) {
            sendJson(res, 404, { error: 'Checklist step not found.' });
            return;
          }
          step.done = typeof body.done === 'boolean' ? body.done : !step.done;
          writeStore(dataFile, store);
        }

        sendJson(res, 200, { document: doc });
        return;
      }

      if (req.method === 'DELETE' && patchMatch) {
        const id = decodeURIComponent(patchMatch[1]);
        const store = readStore(dataFile);
        const before = store.documents.length;
        store.documents = store.documents.filter((item) => item.id !== id);
        if (store.documents.length === before) {
          sendJson(res, 404, { error: 'Saved document not found.' });
          return;
        }
        writeStore(dataFile, store);
        sendJson(res, 200, { deleted: true, id });
        return;
      }

      if (req.method === 'GET' && !pathname.startsWith('/api/')) {
        serveStatic(pathname, res);
        return;
      }

      sendJson(res, 404, { error: 'Endpoint not found' });
    } catch (err) {
      const status = err.message === 'Invalid JSON payload' ? 400 : 500;
      sendJson(res, status, { error: err.message || 'Internal server error' });
    }
  });
}

if (require.main === module) {
  sarvamSuite.loadDotEnv(path.join(__dirname, '.env'));
  const port = Number(process.env.PORT) || DEFAULT_PORT;
  const server = createServer();
  server.listen(port, () => {
    const mode = process.env.SARVAM_API_KEY ? 'LIVE Sarvam AI' : 'Local Simulation';
    console.log(`VaaniBridge running at http://localhost:${port} (${mode} mode)`);
  });
}

module.exports = {
  createServer,
  SUPPORTED_LANGUAGES,
  SAMPLE_DOCUMENTS,
  buildSimulatedAnalysis
};
