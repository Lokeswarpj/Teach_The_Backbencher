import type { LanguageCode } from "./types";

export interface LanguageConfig {
  code: LanguageCode;
  name: string;
  nativeName: string;
  promptInstruction: string;
  emptyInputDoubt: string;
  allCoveredDoubt: string;
  fallbackDoubtPrefix: string;
  fallbackPassedPrefix: string;
  fallbackFailedAnswer: string;
  fallbackWrongAnswer: string;
}

export const SUPPORTED_LANGUAGES: LanguageConfig[] = [
  {
    code: "en-IN",
    name: "English",
    nativeName: "English",
    promptInstruction:
      "Respond in casual, natural Indian English like a curious college backbencher talking to a friend.",
    emptyInputDoubt:
      "Wait, I didn't catch anything! Give me a quick explanation in your own words so I can actually learn this.",
    allCoveredDoubt:
      "Oh! That actually clicked completely. I think I've got every piece now — ready to quiz me on the 5-question test?",
    fallbackDoubtPrefix: "Wait, I'm still confused about one part — can you explain ",
    fallbackPassedPrefix: "From what you taught me: ",
    fallbackFailedAnswer:
      "Uhh, you didn't really explain that part clearly, so I'm completely blanking on this one.",
    fallbackWrongAnswer:
      "Wait, I wrote down what you told me earlier, and now I'm mixed up on this point.",
  },
  {
    code: "kn-IN",
    name: "Kannada",
    nativeName: "ಕನ್ನಡ",
    promptInstruction:
      "Respond in natural, friendly spoken Kannada (Kanglish/everyday college Kannada in Kannada script, keeping standard CS technical terms clear).",
    emptyInputDoubt:
      "ಅಯ್ಯೋ, ಏನೂ ಕೇಳಿಸಲಿಲ್ಲ! ನಿನ್ನ ಸ್ವಂತ ಮಾತಿನಲ್ಲಿ ಸ್ವಲ್ಪ ವಿವರಿಸಿ ಹೇಳು, ನಾನು ಕಲಿತೀನಿ.",
    allCoveredDoubt:
      "ಓಹ್, ಈಗ ಪೂರ್ತಿ ಅರ್ಥ ಆಯ್ತು! ನಾನು 5-ಪ್ರಶ್ನೆಗಳ ಟೆಸ್ಟ್‌ಗೆ ರೆಡಿ ಇದ್ದೀನಿ — ಶುರು ಮಾಡೋಣ್ವಾ?",
    fallbackDoubtPrefix: "ಒಂದು ನಿಮಿಷ, ನನಗೆ ಇನ್ನೂ ಗೊಂದಲ ಇದೆ — ಸ್ವಲ್ಪ ಇದನ್ನ ವಿವರಿಸ್ತೀಯಾ: ",
    fallbackPassedPrefix: "ನೀನು ಹೇಳಿದ್ದರಿಂದ ಅರ್ಥ ಆಗಿದ್ದು: ",
    fallbackFailedAnswer:
      "ಅಯ್ಯೋ, ಈ ಭಾಗವನ್ನು ನೀನು ಇನ್ನೂ ಸ್ಪಷ್ಟವಾಗಿ ಹೇಳಿಲ್ಲ, ಅದಕ್ಕೆ ನನಗೆ ಉತ್ತರ ಗೊತ್ತಾಗ್ತಿಲ್ಲ.",
    fallbackWrongAnswer:
      "ನೀನು ಮೊದಲು ಹೇಳಿದ್ದನ್ನೇ ಬರೆದುಕೊಂಡಿದ್ದೀನಿ, ಆದರೆ ಈಗ ಸ್ವಲ್ಪ ಗೊಂದಲ ಆಗ್ತಿದೆ.",
  },
  {
    code: "hi-IN",
    name: "Hindi",
    nativeName: "हिन्दी",
    promptInstruction:
      "Respond in natural, casual spoken Hindi (everyday college Hinglish in Devanagari script, keeping standard CS technical terms clear).",
    emptyInputDoubt:
      "अरे, कुछ सुनाई नहीं दिया! अपने शब्दों में थोड़ा समझाओ ना, तभी तो मैं सीख पाऊँगा।",
    allCoveredDoubt:
      "ओह, अब पूरा concept समझ आ गया! चलो अब 5-सवाल वाला टेस्ट लेते हैं?",
    fallbackDoubtPrefix: "रुको यार, एक चीज़ अभी भी clear नहीं हुई — थोड़ा ये समझाओगे: ",
    fallbackPassedPrefix: "जो तुमने सिखाया उसके हिसाब से: ",
    fallbackFailedAnswer:
      "यार, तुमने ये वाला part ठीक से समझाया ही नहीं, इसलिए मुझे बिल्कुल idea नहीं है।",
    fallbackWrongAnswer:
      "जो तुमने पहले बताया था वो मैंने नोट किया, पर उसमें मैं थोड़ा confuse हो गया हूँ।",
  },
  {
    code: "ta-IN",
    name: "Tamil",
    nativeName: "தமிழ்",
    promptInstruction:
      "Respond in natural, friendly spoken Tamil (everyday college Tamil in Tamil script, keeping standard CS technical terms clear).",
    emptyInputDoubt:
      "அட, ஒண்ணுமே கேக்கல! உன் சொந்த வார்த்தைகளில் கொஞ்சம் புரியற மாதிரி சொல்லேன்.",
    allCoveredDoubt:
      "ஓ, இப்போ முழுசா புரிஞ்சிருச்சு! 5-கேள்வி டெஸ்ட் எழுதலாமா?",
    fallbackDoubtPrefix: "ஒரு நிமிஷம், எனக்கு இன்னும் ஒரு சந்தேகம் இருக்கு — இத கொஞ்சம் விளக்குவியா: ",
    fallbackPassedPrefix: "நீ சொல்லிக் கொடுத்ததை வச்சு: ",
    fallbackFailedAnswer:
      "நீ இந்தப் பகுதியைத் தெளிவா சொல்லல, அதனால எனக்கு இதுக்குப் பதில் தெரியல.",
    fallbackWrongAnswer:
      "நீ முன்னாடி சொன்னதைக் குறிச்சு வச்சேன், ஆனா அதுல கொஞ்சம் குழப்பம் இருக்கு.",
  },
  {
    code: "te-IN",
    name: "Telugu",
    nativeName: "తెలుగు",
    promptInstruction:
      "Respond in natural, friendly spoken Telugu (everyday college Telugu in Telugu script, keeping standard CS technical terms clear).",
    emptyInputDoubt:
      "అయ్యో, ఏమీ వినిపించలేదు! నీ సొంత మాటల్లో కొంచెం వివరంగా చెప్పు, అప్పుడు నేర్చుకుంటాను.",
    allCoveredDoubt:
      "ఓహ్, ఇప్పుడు మొత్తం అర్థమైంది! 5-ప్రశ్నల టెస్ట్ రాసేయమంటావా?",
    fallbackDoubtPrefix: "ఒక్క నిమిషం, నాకు ఇంకా డౌట్ ఉంది — కొంచెం ఇది చెప్తావా: ",
    fallbackPassedPrefix: "నువ్వు చెప్పిన దాని ప్రకారం: ",
    fallbackFailedAnswer:
      "ఈ భాగం నువ్వు సరిగ్గా చెప్పలేదు కాబట్టి నాకు అస్సలు అర్థం కాలేదు.",
    fallbackWrongAnswer:
      "నువ్వు ముందు చెప్పింది రాసుకున్నాను, కానీ ఇందులో కొంచెం కన్ఫ్యూజన్ ఉంది.",
  },
];

export const LANGUAGE_MAP: Record<LanguageCode, LanguageConfig> = Object.fromEntries(
  SUPPORTED_LANGUAGES.map((lang) => [lang.code, lang]),
) as Record<LanguageCode, LanguageConfig>;

export function getLanguageConfig(code: LanguageCode): LanguageConfig {
  return LANGUAGE_MAP[code] ?? LANGUAGE_MAP["en-IN"];
}
