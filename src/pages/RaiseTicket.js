import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import "./RaiseTicket.css";

/* ================= LANGUAGES ================= */
const LANGUAGES = {
  en: "English",
  hi: "हिंदी",
  te: "తెలుగు",
};

const SPEECH_LANG = {
  en: "en-IN",
  hi: "hi-IN",
  te: "te-IN",
};

/* ================= UI TRANSLATIONS ================= */
const translations = {
  en: {
    raiseTicket: "Raise a New Ticket",
    describeIssue: "Describe your issue (e.g. money deducted but order failed)",
    continue: "Continue",
    analyzing: "Analyzing...",
    chooseCategory: "Or choose a category",
    detectedIssue: "We detected this issue",
    looksCorrect: "Looks Correct",
    change: "Change",
    title: "Title",
    description: "Description",
    submit: "Submit Ticket",
    back: "⬅ Back",
  },
  hi: {
    raiseTicket: "नई शिकायत दर्ज करें",
    describeIssue: "अपनी समस्या बताएं (जैसे पैसा कटा लेकिन ऑर्डर फेल)",
    continue: "जारी रखें",
    analyzing: "विश्लेषण हो रहा है...",
    chooseCategory: "या श्रेणी चुनें",
    detectedIssue: "हमने यह समस्या पहचानी",
    looksCorrect: "सही है",
    change: "बदलें",
    title: "शीर्षक",
    description: "विवरण",
    submit: "टिकट सबमिट करें",
    back: "⬅ वापस",
  },
  te: {
    raiseTicket: "కొత్త టికెట్ నమోదు చేయండి",
    describeIssue: "మీ సమస్యను వివరించండి (ఉదా: డబ్బు కట్ అయ్యింది కానీ ఆర్డర్ ఫెయిల్)",
    continue: "కొనసాగించండి",
    analyzing: "విశ్లేషిస్తోంది...",
    chooseCategory: "లేదా వర్గాన్ని ఎంచుకోండి",
    detectedIssue: "మేము ఈ సమస్యను గుర్తించాము",
    looksCorrect: "సరైనది",
    change: "మార్చండి",
    title: "శీర్షిక",
    description: "వివరణ",
    submit: "టికెట్ సమర్పించండి",
    back: "⬅ వెనక్కి",
  },
};

/* ================= ISSUES DATA (EN KEYS ONLY) ================= */
const issuesData = {
  "Order Issues": {
    hi: "ऑर्डर समस्याएं",
    te: "ఆర్డర్ సమస్యలు",
    issues: {
      "Order not placed after checkout": {
        hi: "चेकआउट के बाद ऑर्डर नहीं हुआ",
        te: "చెక్‌ఔట్ తర్వాత ఆర్డర్ కాలేదు",
      },
      "Order stuck in Processing": {
        hi: "ऑर्डर प्रोसेसिंग में अटका है",
        te: "ఆర్డర్ ప్రాసెసింగ్‌లో నిలిచింది",
      },
      "Duplicate order created": {
        hi: "डुप्लिकेट ऑर्डर बन गया",
        te: "డూప్లికేట్ ఆర్డర్ ఏర్పడింది",
      },
      "Wrong item delivered": {
        hi: "गलत वस्तु डिलीवर हुई",
        te: "తప్పు వస్తువు పంపబడింది",
      },
      "Unable to cancel order": {
        hi: "ऑर्डर रद्द नहीं हो रहा",
        te: "ఆర్డర్ రద్దు చేయలేకపోతున్నాం",
      },
      "Order cancelled automatically": {
        hi: "ऑर्डर अपने आप रद्द हो गया",
        te: "ఆర్డర్ ఆటోమేటిక్‌గా రద్దయ్యింది",
      },
    },
  },

  "Payment Issues": {
    hi: "भुगतान समस्याएं",
    te: "చెల్లింపు సమస్యలు",
    issues: {
      "Amount deducted but order not confirmed": {
        hi: "राशि कटी लेकिन ऑर्डर कन्फर्म नहीं हुआ",
        te: "డబ్బు కట్ అయ్యింది కానీ ఆర్డర్ కన్ఫర్మ్ కాలేదు",
      },
      "Payment failed but money debited": {
        hi: "पेमेंट फेल हुआ लेकिन पैसे कट गए",
        te: "చెల్లింపు విఫలమైంది కానీ డబ్బు కట్ అయ్యింది",
      },
      "Refund delayed beyond promised time": {
        hi: "रिफंड में देरी हो रही है",
        te: "రిఫండ్ ఆలస్యం అవుతోంది",
      },
      "Double payment for one order": {
        hi: "एक ऑर्डर के लिए दो बार भुगतान",
        te: "ఒక ఆర్డర్‌కు రెండుసార్లు చెల్లింపు",
      },
      "Bank shows success but app shows failure": {
        hi: "बैंक सफल लेकिन ऐप असफल",
        te: "బ్యాంక్ సక్సెస్ కానీ యాప్ ఫెయిల్",
      },
      "UPI stuck in pending state": {
        hi: "UPI पेंडिंग में है",
        te: "UPI పెండింగ్‌లో ఉంది",
      },
    },
  },

  "Delivery Issues": {
    hi: "डिलीवरी समस्याएं",
    te: "డెలివరీ సమస్యలు",
    issues: {
      "Delivery delayed": {
        hi: "डिलीवरी में देरी",
        te: "డెలివరీ ఆలస్యం",
      },
      "Order marked delivered but not received": {
        hi: "डिलीवर दिखा लेकिन मिला नहीं",
        te: "డెలివరీ చూపిస్తుంది కానీ అందలేదు",
      },
      "Delivery agent unreachable": {
        hi: "डिलीवरी एजेंट से संपर्क नहीं",
        te: "డెలివరీ ఏజెంట్ అందుబాటులో లేడు",
      },
      "Wrong delivery address": {
        hi: "गलत डिलीवरी पता",
        te: "తప్పు డెలివరీ చిరునామా",
      },
      "Damaged package": {
        hi: "पैकेज खराब है",
        te: "ప్యాకేజ్ దెబ్బతింది",
      },
      "Partial delivery": {
        hi: "आंशिक डिलीवरी",
        te: "పాక్షిక డెలివరీ",
      },
    },
  },

  "Return & Refund Issues": {
    hi: "रिटर्न और रिफंड समस्याएं",
    te: "రిటర్న్ & రిఫండ్ సమస్యలు",
    issues: {
      "Return request rejected": {
        hi: "रिटर्न अनुरोध अस्वीकृत",
        te: "రిటర్న్ అభ్యర్థన తిరస్కరించబడింది",
      },
      "Pickup not scheduled": {
        hi: "पिकअप शेड्यूल नहीं हुआ",
        te: "పికప్ షెడ్యూల్ కాలేదు",
      },
      "Pickup done but refund not initiated": {
        hi: "पिकअप हुआ लेकिन रिफंड नहीं",
        te: "పికప్ అయ్యింది కానీ రిఫండ్ ప్రారంభం కాలేదు",
      },
      "Partial refund received": {
        hi: "आंशिक रिफंड मिला",
        te: "పాక్షిక రిఫండ్ వచ్చింది",
      },
      "Refund credited to wrong account": {
        hi: "रिफंड गलत खाते में गया",
        te: "రిఫండ్ తప్పు ఖాతాలో జమైంది",
      },
      "Refund status unclear": {
        hi: "रिफंड स्थिति स्पष्ट नहीं",
        te: "రిఫండ్ స్థితి స్పష్టంగా లేదు",
      },
    },
  },

  "Account Issues": {
    hi: "खाता संबंधी समस्याएं",
    te: "ఖాతా సమస్యలు",
    issues: {
      "OTP not received": {
        hi: "OTP प्राप्त नहीं हुआ",
        te: "OTP అందలేదు",
      },
      "Account blocked": {
        hi: "खाता ब्लॉक हो गया",
        te: "ఖాతా బ్లాక్ అయ్యింది",
      },
      "Password reset not working": {
        hi: "पासवर्ड रीसेट काम नहीं",
        te: "పాస్‌వర్డ్ రీసెట్ పనిచేయడం లేదు",
      },
      "Multiple accounts created": {
        hi: "एक से अधिक खाते बन गए",
        te: "బహుళ ఖాతాలు సృష్టించబడ్డాయి",
      },
      "Wallet balance not visible": {
        hi: "वॉलेट बैलेंस नहीं दिख रहा",
        te: "వాలెట్ బ్యాలెన్స్ కనిపించలేదు",
      },
    },
  },

  "Offers / App Issues": {
    hi: "ऑफर / ऐप समस्याएं",
    te: "ఆఫర్ / యాప్ సమస్యలు",
    issues: {
      "Coupon not applied": {
        hi: "कूपन लागू नहीं हुआ",
        te: "కూపన్ వర్తించలేదు",
      },
      "Cashback not credited": {
        hi: "कैशबैक नहीं मिला",
        te: "క్యాష్‌బ్యాక్ జమ కాలేదు",
      },
      "Wallet balance mismatch": {
        hi: "वॉलेट बैलेंस मेल नहीं खा रहा",
        te: "వాలెట్ బ్యాలెన్స్ సరిపోలడం లేదు",
      },
      "Wallet deducted but order failed": {
        hi: "पैसे कटे लेकिन ऑर्डर फेल",
        te: "డబ్బు కట్ అయ్యింది కానీ ఆర్డర్ ఫెయిల్",
      },
      "App crashes during checkout": {
        hi: "चेकआउट में ऐप क्रैश",
        te: "చెక్‌ఔట్ సమయంలో యాప్ క్రాష్",
      },
      "Payment page not loading": {
        hi: "पेमेंट पेज लोड नहीं",
        te: "చెల్లింపు పేజీ లోడ్ కావడం లేదు",
      },
    },
  },
};

/* ================= COMPONENT ================= */
export default function RaiseTicket() {
  const navigate = useNavigate();
  const [lang, setLang] = useState("en");
  const t = translations[lang];

  const [step, setStep] = useState(1);
  const [searchText, setSearchText] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const speakingKey = useRef(null);

  /* ================= SPEAK FUNCTION ================= */
  const speak = (text, key) => {
    if (!window.speechSynthesis) return;

    if (speakingKey.current === key) {
      window.speechSynthesis.cancel();
      speakingKey.current = null;
      return;
    }

    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = SPEECH_LANG[lang];
    u.rate = 0.9;
    speakingKey.current = key;
    u.onend = () => (speakingKey.current = null);
    window.speechSynthesis.speak(u);
  };

  const categoryLabel = (c) =>
    lang === "en" ? c : issuesData[c]?.[lang] || c;

  const issueLabel = (c, i) =>
    lang === "en" ? i : issuesData[c]?.issues?.[i]?.[lang] || i;

  const handleCategoryClick = (c) => {
    setSelectedCategory(c);
    setStep(2);
  };

  const handleProblemClick = (p) => {
    setTitle(p);
    setDescription(`Category: ${selectedCategory}\nProblem: ${p}`);
    setStep(3);
  };

  const handleFinalSubmit = async (e) => {
    e.preventDefault();

    await fetch("http://localhost:5050/raise-ticket", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        category: selectedCategory,
        title,
        description,
        user_raw_text: searchText,
      }),
    });

    alert("Ticket Raised Successfully");
    navigate("/dashboard");
  };

  return (
    <div className="raise-ticket-container">
      <select value={lang} onChange={(e) => setLang(e.target.value)}>
        {Object.entries(LANGUAGES).map(([k, v]) => (
          <option key={k} value={k}>{v}</option>
        ))}
      </select>

      <h1>
        {t.raiseTicket}
        
      </h1>

      {step === 1 &&
        Object.keys(issuesData).map((cat) => (
          <div key={cat}>
            <button onClick={() => handleCategoryClick(cat)}>
              {categoryLabel(cat)}
            </button>
            <button onClick={() => speak(categoryLabel(cat), cat)}>🔊</button>
          </div>
        ))}

      {step === 2 &&
        Object.keys(issuesData[selectedCategory].issues).map((issue) => (
          <div key={issue}>
            <button onClick={() => handleProblemClick(issue)}>
              {issueLabel(selectedCategory, issue)}
            </button>
            <button
              onClick={() =>
                speak(issueLabel(selectedCategory, issue), issue)
              }
            >
              🔊
            </button>
          </div>
        ))}

{step === 3 && (
  <form onSubmit={handleFinalSubmit} className="final-step">
    <h2 className="final-heading">
      {issueLabel(selectedCategory, title)}
      <button
        type="button"
        onClick={() =>
          speak(issueLabel(selectedCategory, title), "final-issue")
        }
      >
        🔊
      </button>
    </h2>

    <div className="final-box">
  {/* CATEGORY */}
  <p>
    <strong>{lang === "en" ? "Category" : t.chooseCategory}:</strong>{" "}
    {categoryLabel(selectedCategory)}
    <button
      type="button"
      onClick={() =>
        speak(categoryLabel(selectedCategory), "final-category")
      }
    >
      🔊
    </button>
  </p>

  {/* PROBLEM */}
  <p>
    <strong>{lang === "en" ? "Problem" : t.detectedIssue}:</strong>{" "}
    {issueLabel(selectedCategory, title)}
    <button
      type="button"
      onClick={() =>
        speak(issueLabel(selectedCategory, title), "final-problem")
      }
    >
      🔊
    </button>
  </p>
</div>

    
    <button type="submit" className="submit-btn">
      {t.submit}
    </button>
  </form>
)}

    </div>
  );
}
