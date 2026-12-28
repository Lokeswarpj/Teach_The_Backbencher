import type { LanguageCode } from "./types";

export interface LanguageConfig {
  code: LanguageCode;
  name: string;
  nativeName: string;
  promptInstruction: string;
  openingChitTemplate: string;
  emptyInputDoubt: string;
  unrecognizedInputDoubt: string;
  allCoveredDoubt: string;
  fallbackDoubtPrefix: string;
  fallbackPassedPrefix: string;
  fallbackFailedAnswer: string;
  fallbackWrongAnswer: string;
  misconceptionBadge: string;
  misconceptionButWhy: string;
  misconceptionCaughtLabel: string;
  misconceptionFellLabel: string;
  misconceptionCaughtReaction: string;
  misconceptionFellReaction: string;
  misconceptionUnclearMoveOn: string;
}

export const SUPPORTED_LANGUAGES: LanguageConfig[] = [
  {
    code: "en-IN",
    name: "English",
    nativeName: "English",
    promptInstruction:
      "Respond in casual, natural Indian English like a curious college backbencher talking to a friend.",
    openingChitTemplate:
      "Pssst… I bunked the lecture on {topic}. Explain it fast before sir comes back!",
    emptyInputDoubt:
      "Wait, I didn't catch anything! Give me a quick explanation in your own words so I can actually learn this.",
    unrecognizedInputDoubt:
      "Huh? That looked like random letters or off-topic stuff — I understood zero! Explain the actual topic in plain words so I can learn it.",
    allCoveredDoubt:
      "Oh! That actually clicked completely. I think I've got every piece now — ready to quiz me on the 5-question test?",
    fallbackDoubtPrefix: "Wait, I'm still confused about one part — can you explain ",
    fallbackPassedPrefix: "From what you taught me: ",
    fallbackFailedAnswer:
      "Uhh, you didn't really explain that part clearly, so I'm completely blanking on this one.",
    fallbackWrongAnswer:
      "Wait, I wrote down what you told me earlier, and now I'm mixed up on this point.",
    misconceptionBadge: "Wait, I think it's the opposite?",
    misconceptionButWhy: "But why? Explain what's actually wrong with what I said.",
    misconceptionCaughtLabel: "You caught my mistake",
    misconceptionFellLabel: "You fell for it",
    misconceptionCaughtReaction:
      "Whoa, nice catch! Okay I scratched that out and wrote down your explanation. Keep going, what else should I know?",
    misconceptionFellReaction:
      "Sweet, so I was right! Writing that down in bold for the exam. What else do I need to know?",
    misconceptionUnclearMoveOn:
      "Hmm, still not totally sure why — let's move on! Tell me the rest of the topic or hit the 5-Q test.",
  },
  {
    code: "kn-IN",
    name: "Kannada",
    nativeName: "ಕನ್ನಡ",
    promptInstruction:
      "Respond in natural, friendly spoken Kannada (Kanglish/everyday college Kannada in Kannada script, keeping standard CS technical terms clear).",
    openingChitTemplate:
      "ಪಿಸು… ನಾನು {topic} ಕ್ಲಾಸ್ ಬಂಕ್ ಮಾಡಿದ್ದೀನಿ! ಸರ್ ಬರೋದರೊಳಗೆ ಬೇಗ ಅರ್ಥ ಮಾಡ್ಸೋ.",
    emptyInputDoubt:
      "ಅಯ್ಯೋ, ಏನೂ ಕೇಳಿಸಲಿಲ್ಲ! ನಿನ್ನ ಸ್ವಂತ ಮಾತಿನಲ್ಲಿ ಸ್ವಲ್ಪ ವಿವರಿಸಿ ಹೇಳು, ನಾನು ಕಲಿತೀನಿ.",
    unrecognizedInputDoubt:
      "ಅಯ್ಯೋ, ಇದು ಏನೋ ಗೊತ್ತಾಗದ ಅಕ್ಷರಗಳ ತರ ಇದೆ — ನನಗೆ ಏನೂ ಅರ್ಥ ಆಗಲಿಲ್ಲ! ದಯವಿಟ್ಟು ನಿಜವಾದ ಟಾಪಿಕ್‌ನ್ನು ಸರಳವಾಗಿ ವಿವರಿಸು.",
    allCoveredDoubt:
      "ಓಹ್, ಈಗ ಪೂರ್ತಿ ಅರ್ಥ ಆಯ್ತು! ನಾನು 5-ಪ್ರಶ್ನೆಗಳ ಟೆಸ್ಟ್‌ಗೆ ರೆಡಿ ಇದ್ದೀನಿ — ಶುರು ಮಾಡೋಣ್ವಾ?",
    fallbackDoubtPrefix: "ಒಂದು ನಿಮಿಷ, ನನಗೆ ಇನ್ನೂ ಗೊಂದಲ ಇದೆ — ಸ್ವಲ್ಪ ಇದನ್ನ ವಿವರಿಸ್ತೀಯಾ: ",
    fallbackPassedPrefix: "ನೀನು ಹೇಳಿದ್ದರಿಂದ ಅರ್ಥ ಆಗಿದ್ದು: ",
    fallbackFailedAnswer:
      "ಅಯ್ಯೋ, ಈ ಭಾಗವನ್ನು ನೀನು ಇನ್ನೂ ಸ್ಪಷ್ಟವಾಗಿ ಹೇಳಿಲ್ಲ, ಅದಕ್ಕೆ ನನಗೆ ಉತ್ತರ ಗೊತ್ತಾಗ್ತಿಲ್ಲ.",
    fallbackWrongAnswer:
      "ನೀನು ಮೊದಲು ಹೇಳಿದ್ದನ್ನೇ ಬರೆದುಕೊಂಡಿದ್ದೀನಿ, ಆದರೆ ಈಗ ಸ್ವಲ್ಪ ಗೊಂದಲ ಆಗ್ತಿದೆ.",
    misconceptionBadge: "ತಡಿ, ಇದು ಉಲ್ಟಾ ಅಲ್ಲವಾ?",
    misconceptionButWhy: "ಆದ್ರೆ ಯಾಕೆ? ನಾನು ಹೇಳಿದ್ದರಲ್ಲಿ ಏನು ತಪ್ಪು ಅಂತ ಸ್ವಲ್ಪ ವಿವರಿಸು.",
    misconceptionCaughtLabel: "ನೀನು ನನ್ನ ತಪ್ಪನ್ನು ಹಿಡಿದೆ",
    misconceptionFellLabel: "ನೀನು ನನ್ನ ಮಾತನ್ನು ನಂಬಿಬಿಟ್ಟೆ",
    misconceptionCaughtReaction:
      "ಓಹ್, ಒಳ್ಳೆ ಕ್ಯಾಚ್! ಅದನ್ನು ಹೊಡೆದು ಹಾಕಿ ನೀನು ಹೇಳಿದ್ದನ್ನೇ ಬರೆದುಕೊಂಡೆ. ಮುಂದೆ ಏನು ಅಂತ ಹೇಳು!",
    misconceptionFellReaction:
      "ಸೂಪರ್, ಅಂದ್ರೆ ನಾನು ಹೇಳಿದ್ದೇ ಸರಿ! ಪರೀಕ್ಷೆಗಾಗಿ ಬರೆದುಕೊಳ್ತೀನಿ. ಇನ್ನೇನು ಕಲಿಬೇಕು?",
    misconceptionUnclearMoveOn:
      "ಹ್ಮ್, ಇನ್ನೂ ಕ್ಲಿಯರ್ ಆಗಿಲ್ಲ — ಪರವಾಗಿಲ್ಲ, ಮುಂದಕ್ಕೆ ಹೋಗೋಣ! ಉಳಿದ ಭಾಗ ಹೇಳು ಅಥವಾ 5-Q ಟೆಸ್ಟ್ ಮಾಡು.",
  },
  {
    code: "hi-IN",
    name: "Hindi",
    nativeName: "हिन्दी",
    promptInstruction:
      "Respond in natural, casual spoken Hindi (everyday college Hinglish in Devanagari script, keeping standard CS technical terms clear).",
    openingChitTemplate:
      "अरे सुन… मैंने {topic} वाली क्लास बंक कर दी! सर के आने से पहले जल्दी समझा दे ना।",
    emptyInputDoubt:
      "अरे, कुछ सुनाई नहीं दिया! अपने शब्दों में थोड़ा समझाओ ना, तभी तो मैं सीख पाऊँगा।",
    unrecognizedInputDoubt:
      "अरे यार, ये क्या अजीब अक्षर या कुछ और लिख दिया — मुझे ज़रा भी समझ नहीं आया! असली topic आसान शब्दों में समझाओ।",
    allCoveredDoubt:
      "ओह, अब पूरा concept समझ आ गया! चलो अब 5-सवाल वाला टेस्ट लेते हैं?",
    fallbackDoubtPrefix: "रुको यार, एक चीज़ अभी भी clear नहीं हुई — थोड़ा ये समझाओगे: ",
    fallbackPassedPrefix: "जो तुमने सिखाया उसके हिसाब से: ",
    fallbackFailedAnswer:
      "यार, तुमने ये वाला part ठीक से समझाया ही नहीं, इसलिए मुझे बिल्कुल idea नहीं है।",
    fallbackWrongAnswer:
      "जो तुमने पहले बताया था वो मैंने नोट किया, पर उसमें मैं थोड़ा confuse हो गया हूँ।",
    misconceptionBadge: "रुको, मुझे लगता है इसका उल्टा होता है?",
    misconceptionButWhy: "पर क्यों? मेरी बात में क्या गलत है, थोड़ा समझाओ ना।",
    misconceptionCaughtLabel: "तुमने मेरी गलती पकड़ ली",
    misconceptionFellLabel: "तुम मेरे झांसे में आ गए",
    misconceptionCaughtReaction:
      "वाह, बढ़िया पकड़ा! मैंने वो काट दिया और तुम्हारा जवाब नोट कर लिया। चलो अब आगे बताओ!",
    misconceptionFellReaction:
      "अरे वाह, मतलब मैं ही सही था! यही मोटा-मोटा नोट कर लेता हूँ। और क्या जानना है?",
    misconceptionUnclearMoveOn:
      "हम्म, अभी भी कारण समझ नहीं आया — कोई नहीं, आगे बढ़ते हैं! बाकी समझाओ या 5-Q टेस्ट चलाओ।",
  },
  {
    code: "ta-IN",
    name: "Tamil",
    nativeName: "தமிழ்",
    promptInstruction:
      "Respond in natural, friendly spoken Tamil (everyday college Tamil in Tamil script, keeping standard CS technical terms clear).",
    openingChitTemplate:
      "ஏய் கேளு… நான் {topic} கிளாஸ் கட் அடிச்சிட்டேன்! சார் வர்றதுக்குள்ள சீக்கிரம் புரிய வை.",
    emptyInputDoubt:
      "அட, ஒண்ணுமே கேக்கல! உன் சொந்த வார்த்தைகளில் கொஞ்சம் புரியற மாதிரி சொல்லேன்.",
    unrecognizedInputDoubt:
      "என்னப்பா, இது சம்பந்தமில்லாம ஏதோ எழுத்துங்க மாதிரி இருக்கு — ஒண்ணுமே புரியல! நிஜமான டாபிக்கை எளிமையா சொல்லு.",
    allCoveredDoubt:
      "ஓ, இப்போ முழுசா புரிஞ்சிருச்சு! 5-கேள்வி டெஸ்ட் எழுதலாமா?",
    fallbackDoubtPrefix: "ஒரு நிமிஷம், எனக்கு இன்னும் ஒரு சந்தேகம் இருக்கு — இத கொஞ்சம் விளக்குவியா: ",
    fallbackPassedPrefix: "நீ சொல்லிக் கொடுத்ததை வச்சு: ",
    fallbackFailedAnswer:
      "நீ இந்தப் பகுதியைத் தெளிவா சொல்லல, அதனால எனக்கு இதுக்குப் பதில் தெரியல.",
    fallbackWrongAnswer:
      "நீ முன்னாடி சொன்னதைக் குறிச்சு வச்சேன், ஆனா அதுல கொஞ்சம் குழப்பம் இருக்கு.",
    misconceptionBadge: "இரு, இது தலைகீழா இல்லையா?",
    misconceptionButWhy: "ஆனா ஏன்? நான் சொன்னதுல என்ன தப்புனு கொஞ்சம் விளக்கு.",
    misconceptionCaughtLabel: "என் தப்பைப் பிடிச்சிட்ட",
    misconceptionFellLabel: "என் பேச்சை நம்பிட்டியே",
    misconceptionCaughtReaction:
      "செம கேட்ச்! அதை அடிச்சிட்டு நீ சொன்னதை எழுதிக்கிட்டேன். அடுத்து என்னனு சொல்லு!",
    misconceptionFellReaction:
      "சூப்பர், அப்ப நான் சொன்னதுதான் சரி! எக்ஸாமுக்கு அடிக்கோடிட்டு எழுதிக்கிறேன்.",
    misconceptionUnclearMoveOn:
      "ம்ம், காரணம் இன்னும் புரியல — சரி அடுத்ததுக்குப் போலாம்! மீதிய சொல்லு இல்லனா 5-Q டெஸ்ட் எடு.",
  },
  {
    code: "te-IN",
    name: "Telugu",
    nativeName: "తెలుగు",
    promptInstruction:
      "Respond in natural, friendly spoken Telugu (everyday college Telugu in Telugu script, keeping standard CS technical terms clear).",
    openingChitTemplate:
      "ఒరేయ్ విను… నేను {topic} క్లాస్ బంక్ కొట్టాను! సార్ రాకముందే త్వరగా అర్థమయ్యేలా చెప్పు.",
    emptyInputDoubt:
      "అయ్యో, ఏమీ వినిపించలేదు! నీ సొంత మాటల్లో కొంచెం వివరంగా చెప్పు, అప్పుడు నేర్చుకుంటాను.",
    unrecognizedInputDoubt:
      "ఏంటిది, అర్థం కాని అక్షరాలు లేదా సంబంధం లేని మాటలా ఉన్నాయి — నాకు ఏమీ అర్థం కాలేదు! అసలు టాపిక్‌ను సింపుల్‌గా చెప్పు.",
    allCoveredDoubt:
      "ఓహ్, ఇప్పుడు మొత్తం అర్థమైంది! 5-ప్రశ్నల టెస్ట్ రాసేయమంటావా?",
    fallbackDoubtPrefix: "ఒక్క నిమిషం, నాకు ఇంకా డౌట్ ఉంది — కొంచెం ఇది చెప్తావా: ",
    fallbackPassedPrefix: "నువ్వు చెప్పిన దాని ప్రకారం: ",
    fallbackFailedAnswer:
      "ఈ భాగం నువ్వు సరిగ్గా చెప్పలేదు కాబట్టి నాకు అస్సలు అర్థం కాలేదు.",
    fallbackWrongAnswer:
      "నువ్వు ముందు చెప్పింది రాసుకున్నాను, కానీ ఇందులో కొంచెం కన్ఫ్యూజన్ ఉంది.",
    misconceptionBadge: "ఆగు, ఇది దీనికి రివర్స్ కదా?",
    misconceptionButWhy: "కానీ ఎందుకు? నేను చెప్పిన దాంట్లో తప్పు ఏంటో కొంచెం చెప్పు.",
    misconceptionCaughtLabel: "నా తప్పును పట్టుకున్నావు",
    misconceptionFellLabel: "నా మాటను నమ్మేశావు",
    misconceptionCaughtReaction:
      "సూపర్ క్యాచ్! దాన్ని కొట్టేసి నువ్వు చెప్పింది రాసుకున్నాను. ఇంకేం చెప్పాలో చెప్పు!",
    misconceptionFellReaction:
      "భలే, అంటే నేనే కరెక్ట్ అన్నమాట! ఎగ్జామ్ కోసం రాసేసుకుంటాను. ఇంకేం నేర్చుకోవాలి?",
    misconceptionUnclearMoveOn:
      "హ్మ్, కారణం ఇంకా క్లియర్ కాలేదు — పర్లేదు ముందుకు వెళ్దాం! మిగతాది చెప్పు లేదా 5-Q టెస్ట్ పెట్టు.",
  },
];

export const LANGUAGE_MAP: Record<LanguageCode, LanguageConfig> = Object.fromEntries(
  SUPPORTED_LANGUAGES.map((lang) => [lang.code, lang]),
) as Record<LanguageCode, LanguageConfig>;

export function getLanguageConfig(code: LanguageCode): LanguageConfig {
  return LANGUAGE_MAP[code] ?? LANGUAGE_MAP["en-IN"];
}

export function formatOpeningChit(code: LanguageCode, topicTitle: string): string {
  return getLanguageConfig(code).openingChitTemplate.replace("{topic}", topicTitle);
}
