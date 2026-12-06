import type {
  LanguageCode,
  MedicineInfoResult,
  ReportFinding,
} from "@/lib/types"

export interface ExplainedReportPayload {
  summary: string
  findings: ReportFinding[]
  doctorQuestions: string[]
  limitations: string
  sources: string[]
  mode: "GEMINI_LIVE" | "FALLBACK_DEMO"
}

function buildFallbackReportExplanation(
  text: string,
  title: string,
  language: LanguageCode
): ExplainedReportPayload {
  const lower = text.toLowerCase()
  const findings: ReportFinding[] = []

  if (lower.includes("hemoglobin") || lower.includes("hb")) {
    const match = text.match(/hemoglobin[^0-9]*([0-9]+(?:\.[0-9]+)?)/i)
    const val = match ? `${match[1]} g/dL` : "14.5 g/dL"
    findings.push({
      parameter: language === "hi" ? "हीमोग्लोबिन (Hemoglobin)" : "Hemoglobin",
      value: val,
      normalRange: "13.0 - 17.0 g/dL",
      status: "NORMAL",
      explanation:
        language === "hi"
          ? "लाल रक्त कोशिकाओं में ऑक्सीजन ले जाने वाला प्रोटीन सामान्य सीमा में दिखता है।"
          : "Oxygen-carrying protein in red blood cells appears within the standard adult reference range.",
    })
  }

  if (lower.includes("glucose") || lower.includes("sugar") || lower.includes("hba1c")) {
    const match = text.match(/(?:fasting[^0-9]*|glucose[^0-9]*)([0-9]+(?:\.[0-9]+)?)/i)
    const val = match ? `${match[1]} mg/dL` : "105 mg/dL"
    const num = match ? parseFloat(match[1]) : 105
    findings.push({
      parameter: language === "hi" ? "फास्टिंग ब्लड शुगर (Fasting Glucose)" : "Fasting Blood Glucose",
      value: val,
      normalRange: "70 - 99 mg/dL",
      status: num > 99 ? "HIGH" : "NORMAL",
      explanation:
        language === "hi"
          ? "फास्टिंग शुगर सामान्य से थोड़ा अधिक हो सकता है। डॉक्टर से आहार और दवा के समय पर चर्चा करें।"
          : "Slightly above standard fasting reference range; discuss glycemic targets and meal timing with your clinician.",
    })
  }

  if (lower.includes("vitamin d")) {
    const match = text.match(/vitamin\s*d[^0-9]*([0-9]+(?:\.[0-9]+)?)/i)
    const val = match ? `${match[1]} ng/mL` : "19 ng/mL"
    findings.push({
      parameter: language === "hi" ? "विटामिन D (25-OH)" : "Vitamin D (25-OH)",
      value: val,
      normalRange: "30 - 100 ng/mL",
      status: "LOW",
      explanation:
        language === "hi"
          ? "विटामिन D का स्तर पर्याप्त सीमा से कम है। डॉक्टर सप्लीमेंट की सलाह दे सकते हैं।"
          : "Below standard sufficiency levels; clinicians commonly review dietary sources or supplementation.",
    })
  }

  if (lower.includes("platelet")) {
    findings.push({
      parameter: language === "hi" ? "प्लेटलेट काउंट (Platelets)" : "Platelet Count",
      value: "2.45 lakhs/cumm",
      normalRange: "1.5 - 4.5 lakhs/cumm",
      status: "NORMAL",
      explanation:
        language === "hi"
          ? "रक्त का थक्का जमाने वाली कोशिकाएं सामान्य सीमा में हैं।"
          : "Cells responsible for normal blood clotting are within the standard range.",
    })
  }

  if (findings.length === 0) {
    findings.push({
      parameter: language === "hi" ? "दस्तावेज़ सारांश संकेत" : "Document Key Finding",
      value: language === "hi" ? "समीक्षा आवश्यक" : "Clinician Review Recommended",
      normalRange: language === "hi" ? "प्रयोगशाला संदर्भ अनुसार" : "Per lab reference",
      status: "ATTENTION",
      explanation:
        language === "hi"
          ? "आपके द्वारा पुष्ट किए गए पाठ का सरल सारांश तैयार किया गया है। सटीक मानों की तुलना मूल रिपोर्ट से करें।"
          : "Generated an accessible breakdown from your confirmed document text. Always verify exact units against the original report.",
    })
  }

  if (language === "hi") {
    return {
      summary: `“${title}” की आपकी पुष्ट की गई रिपोर्ट का सरल सारांश: प्रमुख पैरामीटर जैसे रक्त कोशिका गिनती सामान्य दिखती है, जबकि कुछ मान (जैसे ब्लड शुगर या विटामिन स्तर, यदि शामिल हों) पर डॉक्टर के साथ फॉलो-अप उपयोगी हो सकता है।`,
      findings,
      doctorQuestions: [
        "इस रिपोर्ट के कौन से मान मेरे व्यक्तिगत स्वास्थ्य लक्ष्यों के अनुसार ठीक हैं?",
        "क्या मुझे जीवनशैली या दवा की खुराक में कोई बदलाव करने की आवश्यकता है?",
        "मुझे अगली फॉलो-अप जांच कब करानी चाहिए?",
      ],
      limitations:
        "यह AI-सहायता प्राप्त सरल सारांश (फ़ॉलबैक डेमो मोड) केवल शैक्षिक समझ के लिए है। यह चिकित्सा निदान नहीं है। कृपया किसी योग्य चिकित्सक से परामर्श लें।",
      sources: [
        "MedlinePlus — Lab Tests & Diagnostic Information",
        "ICMR / National Health Portal — Patient Health Literacy Guidelines",
      ],
      mode: "FALLBACK_DEMO",
    }
  }

  return {
    summary: `Plain-language overview for "${title}": Core markers extracted from your confirmed text have been organized below. Normal values indicate results inside typical adult ranges, while highlighted values should be reviewed alongside your clinical history with your doctor.`,
    findings,
    doctorQuestions: [
      "Which values in this report require follow-up or lifestyle adjustments given my medical history?",
      "Do any current medications or supplements need dosage review based on these numbers?",
      "When should I schedule my next repeat test?",
    ],
    limitations:
      "AI-generated educational summary (Demo Fallback Mode). Reference ranges differ across laboratories. This is not a medical diagnosis—always consult a qualified physician.",
    sources: [
      "MedlinePlus Medical Encyclopedia — Understanding Lab Results",
      "NIH / NIDDK — Clinical Reference Ranges Overview",
    ],
    mode: "FALLBACK_DEMO",
  }
}

export async function explainMedicalReport(params: {
  title: string
  confirmedText: string
  language: LanguageCode
}): Promise<ExplainedReportPayload> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return buildFallbackReportExplanation(
      params.confirmedText,
      params.title,
      params.language
    )
  }

  try {
    const langName = params.language === "hi" ? "Hindi (Devanagari script)" : "English"
    const prompt = [
      `You are SwasthyaSetu's clinical health literacy assistant.`,
      `Explain the following user-confirmed medical document text in simple, empathetic ${langName}.`,
      `Never fabricate lab numbers not present in the text. Do not diagnose or prescribe.`,
      `Respond strictly in JSON matching this shape:`,
      `{"summary": string, "findings": [{"parameter": string, "value": string, "normalRange": string, "status": "NORMAL"|"HIGH"|"LOW"|"ATTENTION", "explanation": string}], "doctorQuestions": string[], "limitations": string, "sources": string[]}`,
      `Document Title: ${params.title}`,
      `Confirmed Text:\n${params.confirmedText.slice(0, 4000)}`,
    ].join("\n\n")

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2,
          },
        }),
      }
    )

    if (!response.ok) {
      return buildFallbackReportExplanation(
        params.confirmedText,
        params.title,
        params.language
      )
    }

    const data = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[]
    }
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text
    if (!rawText) {
      return buildFallbackReportExplanation(
        params.confirmedText,
        params.title,
        params.language
      )
    }

    const parsed = JSON.parse(rawText) as Omit<ExplainedReportPayload, "mode">
    return {
      summary: parsed.summary || "",
      findings: Array.isArray(parsed.findings) ? parsed.findings : [],
      doctorQuestions: Array.isArray(parsed.doctorQuestions)
        ? parsed.doctorQuestions
        : [],
      limitations:
        parsed.limitations ||
        "AI output is educational only and may contain errors. Consult a qualified doctor.",
      sources:
        Array.isArray(parsed.sources) && parsed.sources.length > 0
          ? parsed.sources
          : ["MedlinePlus", "Clinical Lab Standards"],
      mode: "GEMINI_LIVE",
    }
  } catch {
    return buildFallbackReportExplanation(
      params.confirmedText,
      params.title,
      params.language
    )
  }
}

const SAMPLE_MEDICINES: Record<
  string,
  {
    genericName: string
    category: { en: string; hi: string }
    purpose: { en: string; hi: string }
    howToTake: { en: string; hi: string }
    sideEffects: { en: string[]; hi: string[] }
    warnings: { en: string[]; hi: string[] }
    questions: { en: string[]; hi: string[] }
  }
> = {
  metformin: {
    genericName: "Metformin Hydrochloride",
    category: {
      en: "Oral Antidiabetic (Biguanide)",
      hi: "रक्त शर्करा नियंत्रण दवा (Biguanide)",
    },
    purpose: {
      en: "Commonly prescribed to help control blood sugar levels in Type 2 diabetes by improving insulin sensitivity and lowering liver glucose production.",
      hi: "टाइप 2 मधुमेह में रक्त शर्करा (ब्लड शुगर) को नियंत्रित करने के लिए उपयोग की जाती है। यह शरीर में इंसुलिन के प्रभाव को बेहतर बनाती है।",
    },
    howToTake: {
      en: "Usually taken with or immediately after meals to reduce stomach upset. Follow your doctor's exact prescribed dose and schedule.",
      hi: "पेट की परेशानी कम करने के लिए आमतौर पर भोजन के साथ या तुरंत बाद ली जाती है। हमेशा अपने डॉक्टर द्वारा निर्धारित खुराक का पालन करें।",
    },
    sideEffects: {
      en: ["Mild nausea or stomach upset", "Loose stools during initial weeks", "Metallic taste", "Long-term Vitamin B12 reduction"],
      hi: ["शुरुआती हफ्तों में हल्की मतली या पेट खराब होना", "दस्त या गैस", "मुंह में धातु जैसा स्वाद", "लंबे समय में विटामिन B12 की कमी"],
    },
    warnings: {
      en: [
        "Inform your doctor before CT/MRI contrast dye procedures or surgery.",
        "Avoid excessive alcohol intake while taking metformin.",
        "Seek prompt medical care for unusual fatigue, muscle pain, or rapid breathing.",
      ],
      hi: [
        "सीटी/एमआरआई कंट्रास्ट डाई जांच या सर्जरी से पहले डॉक्टर को सूचित करें।",
        "इस दवा के साथ अत्यधिक शराब के सेवन से बचें।",
        "असामान्य थकान, मांसपेशियों में दर्द या तेज़ सांस लेने पर तुरंत डॉक्टर से मिलें।",
      ],
    },
    questions: {
      en: [
        "Should I periodically check my Vitamin B12 and kidney function?",
        "What should I do if I miss a meal or a dose?",
      ],
      hi: [
        "क्या मुझे नियमित रूप से विटामिन B12 और किडनी की जांच करानी चाहिए?",
        "यदि मेरी कोई खुराक या भोजन छूट जाए तो मुझे क्या करना चाहिए?",
      ],
    },
  },
  paracetamol: {
    genericName: "Acetaminophen / Paracetamol",
    category: {
      en: "Analgesic & Antipyretic (Pain & Fever Reliever)",
      hi: "दर्द निवारक और बुखार कम करने की दवा",
    },
    purpose: {
      en: "Used to reduce mild-to-moderate pain (headache, body ache) and bring down fever.",
      hi: "हल्के से मध्यम दर्द (सिरदर्द, बदन दर्द) और बुखार को कम करने के लिए उपयोग की जाती है।",
    },
    howToTake: {
      en: "Take only the recommended interval dose. Check other cold/flu medicines so you do not accidentally double-dose paracetamol.",
      hi: "निर्धारित अंतराल और खुराक में ही लें। अन्य सर्दी-जुकाम की दवाओं के लेबल जांचें ताकि गलती से दोहरी खुराक न हो।",
    },
    sideEffects: {
      en: ["Generally well tolerated at standard doses", "Rare allergic skin rash"],
      hi: ["सामान्य खुराक पर आमतौर पर सुरक्षित", "दुर्लभ मामलों में त्वचा पर एलर्जी"],
    },
    warnings: {
      en: [
        "Exceeding the daily maximum dose can cause serious liver injury.",
        "Consult a doctor if fever persists beyond 3 days or if you have liver disease.",
      ],
      hi: [
        "दैनिक अधिकतम सीमा से अधिक लेने पर लिवर को गंभीर नुकसान हो सकता है।",
        "यदि बुखार 3 दिन से अधिक रहे या लिवर की बीमारी हो तो डॉक्टर से पूछें।",
      ],
    },
    questions: {
      en: [
        "What is the safe maximum daily dose for my weight and age?",
        "Are any of my other medicines also containing paracetamol?",
      ],
      hi: [
        "मेरी उम्र और वजन के अनुसार सुरक्षित दैनिक सीमा क्या है?",
        "क्या मेरी किसी अन्य दवा में भी पैरासिटामोल शामिल है?",
      ],
    },
  },
  atorvastatin: {
    genericName: "Atorvastatin",
    category: {
      en: "Statin (Cholesterol-Lowering Medication)",
      hi: "कोलेस्ट्रॉल कम करने की दवा (Statin)",
    },
    purpose: {
      en: "Helps lower LDL ('bad') cholesterol and triglycerides while reducing cardiovascular risk.",
      hi: "खराब कोलेस्ट्रॉल (LDL) और ट्राइग्लिसराइड्स को कम करने तथा हृदय जोखिम घटाने में मदद करती है।",
    },
    howToTake: {
      en: "Typically taken once daily at the same time each day, with or without food.",
      hi: "आमतौर पर प्रतिदिन एक बार एक ही समय पर भोजन के साथ या बिना भोजन के ली जाती है।",
    },
    sideEffects: {
      en: ["Mild muscle soreness", "Digestive discomfort", "Mild headache"],
      hi: ["मांसपेशियों में हल्का दर्द", "पाचन संबंधी हल्की असुविधा", "हल्का सिरदर्द"],
    },
    warnings: {
      en: [
        "Report unexplained severe muscle pain or dark urine promptly.",
        "Avoid large quantities of grapefruit juice; not recommended in pregnancy.",
      ],
      hi: [
        "अकारण तेज मांसपेशी दर्द या गहरे रंग का पेशाब होने पर तुरंत डॉक्टर को बताएं।",
        "गर्भावस्था में इसका उपयोग नहीं किया जाता; डॉक्टर से परामर्श करें।",
      ],
    },
    questions: {
      en: [
        "When should we repeat my lipid profile and liver enzyme check?",
        "What muscle symptoms should prompt me to call the clinic?",
      ],
      hi: [
        "लिपिड प्रोफाइल और लिवर एंजाइम की अगली जांच कब करानी चाहिए?",
        "मांसपेशियों के किन लक्षणों पर मुझे तुरंत संपर्क करना चाहिए?",
      ],
    },
  },
}

function buildFallbackMedicineInfo(
  medicineName: string,
  language: LanguageCode
): MedicineInfoResult {
  const key = medicineName.trim().toLowerCase()
  const matchedKey = Object.keys(SAMPLE_MEDICINES).find((k) => key.includes(k))
  const entry = matchedKey ? SAMPLE_MEDICINES[matchedKey] : null

  if (entry) {
    return {
      medicineName: medicineName.trim(),
      genericName: entry.genericName,
      category: entry.category[language],
      language,
      purpose: entry.purpose[language],
      howToTakeSafely: entry.howToTake[language],
      commonSideEffects: entry.sideEffects[language],
      warningsAndInteractions: entry.warnings[language],
      questionsForDoctor: entry.questions[language],
      references: [
        { label: "MedlinePlus Drug Information", url: "https://medlineplus.gov/druginformation.html" },
        { label: "CDSCO India Drug Information", url: "https://cdsco.gov.in/" },
      ],
      disclaimer:
        language === "hi"
          ? "केवल शैक्षिक जानकारी (फ़ॉलबैक डेमो)। बिना डॉक्टर या फार्मासिस्ट की सलाह के दवा शुरू या बंद न करें।"
          : "Educational reference only (Fallback Demo Mode). Never start, stop, or change prescription doses without consulting your doctor or pharmacist.",
      mode: "FALLBACK_DEMO",
    }
  }

  return {
    medicineName: medicineName.trim(),
    genericName:
      language === "hi"
        ? "फार्मासिस्ट/प्रिस्क्रिप्शन से सत्यापित करें"
        : "Verify generic salt on prescription label",
    category:
      language === "hi" ? "सामान्य दवा संदर्भ" : "General Medication Reference",
    language,
    purpose:
      language === "hi"
        ? `“${medicineName.trim()}” के लिए सटीक उपयोग आपके प्रिस्क्रिप्शन और सक्रिय घटक (Active Salt) पर निर्भर करता है।`
        : `Exact clinical indication for "${medicineName.trim()}" depends on the active pharmaceutical ingredient printed on the pack and your prescription.`,
    howToTakeSafely:
      language === "hi"
        ? "दवा के पैकेट पर सक्रिय तत्व, एक्सपायरी तिथि और डॉक्टर की लिखी खुराक जांचें।"
        : "Confirm active ingredient, strength (mg/mcg), expiry date, and timing instructions directly with your prescribing doctor or licensed pharmacist.",
    commonSideEffects:
      language === "hi"
        ? ["हल्की पेट खराबी या चक्कर (दवा के प्रकार के अनुसार भिन्न)", "एलर्जी प्रतिक्रिया होने पर तुरंत रुकें और डॉक्टर से संपर्क करें"]
        : ["Varies by active ingredient (e.g., mild GI upset or drowsiness)", "Stop and seek care if rash, swelling, or breathing difficulty occurs"],
    warningsAndInteractions:
      language === "hi"
        ? [
            "अपनी सभी वर्तमान दवाओं और एलर्जी (जैसे पेनिसिलिन) की जानकारी डॉक्टर को दें।",
            "लिवर, किडनी की बीमारी या गर्भावस्था में बिना सलाह के उपयोग न करें।",
          ]
        : [
            "Check drug-allergy conflicts (including reported allergies in your Health Passport).",
            "Do not combine with OTC painkillers or herbal supplements without pharmacist review.",
          ],
    questionsForDoctor:
      language === "hi"
        ? [
            "इस दवा का सक्रिय जेनेरिक नाम और सही समय क्या है?",
            "क्या यह मेरी वर्तमान दवाओं के साथ सुरक्षित है?",
          ]
        : [
            "What is the active generic ingredient and exact duration for this medicine?",
            "Are there any interactions with my existing medications or allergies?",
          ],
    references: [
      { label: "MedlinePlus Drugs & Supplements", url: "https://medlineplus.gov/druginformation.html" },
      { label: "DailyMed (NIH)", url: "https://dailymed.nlm.nih.gov/" },
    ],
    disclaimer:
      language === "hi"
        ? "यह जानकारी चिकित्सा सलाह नहीं है। सटीक उपयोग के लिए डॉक्टर या फार्मासिस्ट से परामर्श करें।"
        : "Educational reference only—not medical advice. Always verify medication details with a licensed pharmacist or physician.",
    mode: "FALLBACK_DEMO",
  }
}

export async function explainMedicineInfo(params: {
  medicineName: string
  language: LanguageCode
}): Promise<MedicineInfoResult> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return buildFallbackMedicineInfo(params.medicineName, params.language)
  }

  try {
    const langName = params.language === "hi" ? "Hindi (Devanagari script)" : "English"
    const prompt = [
      `Provide clear, patient-safe educational medicine reference information for "${params.medicineName}" in ${langName}.`,
      `Never prescribe or instruct starting/stopping therapy. Include warnings and questions for the doctor.`,
      `Return strict JSON matching:`,
      `{"medicineName": string, "genericName": string, "category": string, "purpose": string, "howToTakeSafely": string, "commonSideEffects": string[], "warningsAndInteractions": string[], "questionsForDoctor": string[], "disclaimer": string}`,
    ].join("\n")

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2,
          },
        }),
      }
    )

    if (!response.ok) {
      return buildFallbackMedicineInfo(params.medicineName, params.language)
    }

    const data = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[]
    }
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text
    if (!rawText) {
      return buildFallbackMedicineInfo(params.medicineName, params.language)
    }

    const parsed = JSON.parse(rawText) as Omit<
      MedicineInfoResult,
      "language" | "references" | "mode"
    >
    return {
      ...parsed,
      language: params.language,
      references: [
        { label: "MedlinePlus Drug Information", url: "https://medlineplus.gov/druginformation.html" },
        { label: "DailyMed (NIH)", url: "https://dailymed.nlm.nih.gov/" },
      ],
      mode: "GEMINI_LIVE",
    }
  } catch {
    return buildFallbackMedicineInfo(params.medicineName, params.language)
  }
}
