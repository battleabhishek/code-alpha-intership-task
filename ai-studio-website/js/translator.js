/* Tab 2: AI Language Translator (11 Languages, Tone Adaptation, Transliteration, TTS & Phrasebook) */
(function () {
  "use strict";

  const LANG_META = {
    en: { name: "English", bcp47: "en-US", rtl: false },
    es: { name: "Spanish", bcp47: "es-ES", rtl: false },
    fr: { name: "French", bcp47: "fr-FR", rtl: false },
    de: { name: "German", bcp47: "de-DE", rtl: false },
    hi: { name: "Hindi", bcp47: "hi-IN", rtl: false },
    ja: { name: "Japanese", bcp47: "ja-JP", rtl: false },
    ko: { name: "Korean", bcp47: "ko-KR", rtl: false },
    ar: { name: "Arabic", bcp47: "ar-SA", rtl: true },
    pt: { name: "Portuguese", bcp47: "pt-BR", rtl: false },
    it: { name: "Italian", bcp47: "it-IT", rtl: false },
    zh: { name: "Chinese", bcp47: "zh-CN", rtl: false }
  };

  const QUICK_SAMPLES = [
    {
      label: "Travel & Coffee",
      text: "Hello! Can you recommend a great local coffee shop near the museum?"
    },
    {
      label: "Business Meeting",
      text: "Thank you for joining today. Let us review the project timeline and milestones."
    },
    {
      label: "AI & Technology",
      text: "This artificial intelligence model translates speech and generates music in real time."
    },
    {
      label: "Greeting & Help",
      text: "Good morning, how are you? Could you please help me find the train station?"
    }
  ];

  // Curated parallel corpus keyed by normalized English sentence
  const PARALLEL_CORPUS = {
    "hello can you recommend a great local coffee shop near the museum": {
      es: {
        natural: "¡Hola! ¿Puedes recomendar una buena cafetería local cerca del museo?",
        formal: "Buenos días. ¿Podría recomendarme una excelente cafetería local cerca del museo?",
        casual: "¡Ey! ¿Conoces algún buen café por aquí cerca del museo?"
      },
      fr: {
        natural: "Bonjour ! Pouvez-vous recommander un bon café local près du musée ?",
        formal: "Bonjour. Pourriez-vous me recommander un excellent café à proximité du musée ?",
        casual: "Salut ! Tu connais un bon café du coin près du musée ?"
      },
      de: {
        natural: "Hallo! Kannst du ein gutes lokales Café in der Nähe des Museums empfehlen?",
        formal: "Guten Tag! Könnten Sie ein ausgezeichnetes Café nahe dem Museum empfehlen?",
        casual: "Hi! Kennst du ein cooles Café hier beim Museum?"
      },
      hi: {
        natural: "नमस्ते! क्या आप संग्रहालय के पास एक अच्छी स्थानीय कॉफ़ी शॉप सुझा सकते हैं?",
        formal: "नमस्कार! क्या आप कृपया संग्रहालय के निकट कोई उत्तम कॉफ़ी शॉप बता सकते हैं?",
        casual: "हाय! म्यूज़ियम के पास कोई बढ़िया कॉफ़ी शॉप बताओ ना?",
        roman: "Namaste! Kya aap sangrahalay ke paas ek acchi sthaniya coffee shop sujha sakte hain?"
      },
      ja: {
        natural: "こんにちは！博物館の近くでおすすめの地元のカフェはありますか？",
        formal: "こんにちは。博物館の近くで素晴らしいカフェをご紹介いただけますか？",
        casual: "ねえ、博物館の近くにいい感じのカフェある？",
        roman: "Konnichiwa! Hakubutsukan no chikaku de osusume no jimoto no kafe wa arimasu ka?"
      },
      ko: {
        natural: "안녕하세요! 박물관 근처에 좋은 로컬 커피숍을 추천해 주실 수 있나요?",
        formal: "안녕하십니까. 박물관 인근의 훌륭한 카페를 추천해 주시겠습니까?",
        casual: "안녕! 박물관 근처에 괜찮은 카페 추천해 줄래?",
        roman: "Annyeonghaseyo! Bangmulgwan geuncheo-e joheun rokeol keopisyobeul chucheonhae jusil su innayo?"
      },
      ar: {
        natural: "مرحبًا! هل يمكنك ترشيح مقهى محلي رائع بالقرب من المتحف؟",
        formal: "تحية طيبة، هل تتكرم بترشيح مقهى محلي مميز بالقرب من المتحف؟",
        casual: "أهلًا! تعرف مقهى حلو قريب من المتحف؟",
        roman: "Marhaban! Hal yumkinuka tarshih maqha mahalli ra'i bil-qurb min al-mathaf?"
      },
      pt: {
        natural: "Olá! Você pode recomendar uma ótima cafeteria local perto do museu?",
        formal: "Olá. Poderia recomendar uma excelente cafeteria local próxima ao museu?",
        casual: "Oi! Indica uma cafeteria legal aqui perto do museu?"
      },
      it: {
        natural: "Ciao! Puoi consigliare un ottimo caffè locale vicino al museo?",
        formal: "Buongiorno, potrebbe consigliarmi un'ottima caffetteria vicino al museo?",
        casual: "Ciao! Conosci un bel bar qui vicino al museo?"
      },
      zh: {
        natural: "你好！你能推荐博物馆附近一家很棒的本地咖啡馆吗？",
        formal: "您好！请问您能推荐一家博物馆附近的优质本地咖啡馆吗？",
        casual: "嗨！博物馆附近有什么好喝的本地咖啡店推荐吗？",
        roman: "Nǐ hǎo! Nǐ néng tuījiàn bówùguǎn fùjìn yī jiā hěn bàng de běndì kāfēiguǎn ma?"
      }
    },
    "thank you for joining today let us review the project timeline and milestones": {
      es: {
        natural: "Gracias por acompañarnos hoy. Revisemos el cronograma y los hitos del proyecto.",
        formal: "Les agradecemos su asistencia hoy. Examinemos el calendario y los hitos del proyecto.",
        casual: "¡Gracias por conectarse hoy! Veamos las fechas y metas del proyecto."
      },
      fr: {
        natural: "Merci de nous rejoindre aujourd'hui. Passons en revue le calendrier et les jalons du projet.",
        formal: "Nous vous remercions de votre présence. Examinons le calendrier et les étapes clés du projet.",
        casual: "Merci d'être là aujourd'hui ! On regarde le planning et les étapes du projet ?"
      },
      de: {
        natural: "Danke für eure Teilnahme heute. Lasst uns den Projektzeitplan und die Meilensteine prüfen.",
        formal: "Vielen Dank für Ihre heutige Teilnahme. Lassen Sie uns den Projektzeitplan besprechen.",
        casual: "Danke, dass ihr heute dabei seid. Schauen wir auf Timeline und Meilensteine."
      },
      hi: {
        natural: "आज जुड़ने के लिए धन्यवाद। आइए प्रोजेक्ट की समय-सीमा और प्रमुख पड़ावों की समीक्षा करें।",
        formal: "आज की बैठक में सम्मिलित होने के लिए धन्यवाद। कृपया परियोजना की समय-सारणी की समीक्षा करें।",
        casual: "आज जुड़ने के लिए शुक्रिया। चलो प्रोजेक्ट की टाइमलाइन और माइलस्टोन देखते हैं।",
        roman: "Aaj judne ke liye dhanyavaad. Aaiye project ki samay-seema aur pramukh padavon ki samiksha karein."
      },
      ja: {
        natural: "本日はご参加ありがとうございます。プロジェクトのスケジュールとマイルストーンを確認しましょう。",
        formal: "本日はご出席賜り誠にありがとうございます。計画と主要工程を確認いたします。",
        casual: "今日は参加ありがとう！プロジェクトの予定とマイルストーンを見よう。",
        roman: "Honjitsu wa gosanka arigatou gozaimasu. Purojekuto no sukejūru to mairusutōn o kakunin shimashou."
      },
      ko: {
        natural: "오늘 참석해 주셔서 감사합니다. 프로젝트 일정과 마일스톤을 검토하겠습니다.",
        formal: "금일 회의에 참석해 주셔서 감사드립니다. 프로젝트 일정 및 주요 과업을 검토하겠습니다.",
        casual: "오늘 와줘서 고마워요. 프로젝트 일정이랑 마일스톤 같이 확인해요.",
        roman: "Oneul chamseokhae jusyeoseo gamsahamnida. Peurojekteu iljeong-gwa mailseutoneul geomtohagesseumnida."
      },
      ar: {
        natural: "شكرًا لانضمامكم اليوم. دعونا نراجع الجدول الزمني للمشروع وأهم المراحل.",
        formal: "نشكركم على حضوركم اليوم. لنستعرض الجدول الزمني والمعالم الرئيسية للمشروع.",
        casual: "شكرًا لحضوركم اليوم، خلّونا نراجع خطة المشروع والمراحل.",
        roman: "Shukran li-indimamikum al-yawm. Da'una nuraji' al-jadwal al-zamani lil-mashru'."
      },
      pt: {
        natural: "Obrigado por participar hoje. Vamos revisar o cronograma e os marcos do projeto.",
        formal: "Agradecemos sua presença hoje. Analisemos o cronograma e os marcos do projeto.",
        casual: "Valeu por entrar hoje! Bora revisar os prazos e metas do projeto."
      },
      it: {
        natural: "Grazie per essere qui oggi. Esaminiamo la pianificazione e le tappe del progetto.",
        formal: "Vi ringraziamo per la partecipazione odierna. Esaminiamo il programma del progetto.",
        casual: "Grazie per esserci oggi! Diamo un'occhiata a tempi e tappe del progetto."
      },
      zh: {
        natural: "感谢今天大家参加。让我们一起回顾项目时间表和关键里程碑。",
        formal: "感谢各位今日拨冗出席。下面我们共同审阅项目进度表与里程碑。",
        casual: "谢谢大家今天来开会，咱们过一下项目排期和节点吧。",
        roman: "Gǎnxiè jīntiān dàjiā cānjiā. Ràng wǒmen yīqǐ huígù xiàngmù shíjiānbiǎo hé lǐchéngbēi."
      }
    },
    "this artificial intelligence model translates speech and generates music in real time": {
      es: {
        natural: "Este modelo de inteligencia artificial traduce el habla y genera música en tiempo real.",
        formal: "Este sistema de inteligencia artificial realiza traducción de voz y síntesis musical en tiempo real.",
        casual: "Esta IA traduce lo que dices y crea música al instante."
      },
      fr: {
        natural: "Ce modèle d'intelligence artificielle traduit la parole et génère de la musique en temps réel.",
        formal: "Ce modèle d'intelligence artificielle assure la traduction vocale et la création musicale en temps réel.",
        casual: "Cette IA traduit la voix et compose de la musique en direct."
      },
      de: {
        natural: "Dieses KI-Modell übersetzt Sprache und erzeugt Musik in Echtzeit.",
        formal: "Dieses Modell der künstlichen Intelligenz übersetzt Sprache und synthetisiert Musik in Echtzeit.",
        casual: "Diese KI übersetzt Sprache und macht Musik live in Echtzeit."
      },
      hi: {
        natural: "यह आर्टिफिशियल इंटेलिजेंस मॉडल वास्तविक समय में आवाज़ का अनुवाद करता है और संगीत बनाता है।",
        formal: "यह कृत्रिम बुद्धिमत्ता प्रणाली वास्तविक समय में वाणी का अनुवाद एवं संगीत का सृजन करती है।",
        casual: "ये AI मॉडल तुरंत बोलकर अनुवाद करता है और म्यूज़िक भी बना देता है।",
        roman: "Yah artificial intelligence model vastavik samay mein aawaz ka anuvaad karta hai aur sangeet banata hai."
      },
      ja: {
        natural: "この人工知能モデルは、音声を翻訳し、リアルタイムで音楽を生成します。",
        formal: "本人工知能モデルは、音声翻訳および音楽生成をリアルタイムで実行いたします。",
        casual: "このAIモデル、リアルタイムで音声を翻訳して音楽も作れるんだよ。",
        roman: "Kono jinkō chinō moderu wa, onsei o hon'yaku shi, riarutaimu de ongaku o seisei shimasu."
      },
      ko: {
        natural: "이 인공지능 모델은 음성을 번역하고 실시간으로 음악을 생성합니다.",
        formal: "본 인공지능 모델은 음성 번역 및 실시간 음악 생성을 수행합니다.",
        casual: "이 AI 모델은 말도 번역해 주고 실시간으로 음악도 만들어 줘요.",
        roman: "I ingongjineung modeureun eumseongeul beonyeokhago silsigan-euro eumageul saengseonghamnida."
      },
      ar: {
        natural: "يقوم نموذج الذكاء الاصطناعي هذا بترجمة الكلام وتوليد الموسيقى في الوقت الفعلي.",
        formal: "يعمل نموذج الذكاء الاصطناعي هذا على ترجمة الصوت وتوليد الموسيقى بصورة فورية.",
        casual: "نموذج الذكاء الاصطناعي هذا يترجم الكلام ويألف موسيقى بنفس اللحظة.",
        roman: "Yaqum namudhaj al-dhaka' al-istina'i hadha bi-tarjamat al-kalam wa tawlid al-musiqa fi al-waqt al-fi'li."
      },
      pt: {
        natural: "Este modelo de inteligência artificial traduz fala e gera música em tempo real.",
        formal: "Este modelo de inteligência artificial realiza tradução de voz e geração musical em tempo real.",
        casual: "Essa IA traduz a fala e cria música na hora."
      },
      it: {
        natural: "Questo modello di intelligenza artificiale traduce il parlato e genera musica in tempo reale.",
        formal: "Questo sistema di intelligenza artificiale traduce il parlato e compone musica in tempo reale.",
        casual: "Questa IA traduce la voce e crea musica dal vivo."
      },
      zh: {
        natural: "这个人工智能模型可以实时翻译语音并生成音乐。",
        formal: "该人工智能模型能够实时进行语音翻译与音乐生成。",
        casual: "这个 AI 模型能一边实时翻译说话，一边直接生成音乐。",
        roman: "Zhège réngōng zhìnéng móxíng kěyǐ shíshí fānyì yǔyīn bìng shēngchéng yīnyuè."
      }
    },
    "good morning how are you could you please help me find the train station": {
      es: {
        natural: "Buenos días, ¿cómo estás? ¿Podrías ayudarme a encontrar la estación de tren?",
        formal: "Buenos días, ¿cómo se encuentra? ¿Sería tan amable de indicarme la estación de tren?",
        casual: "¡Hola, buenos días! ¿Qué tal? ¿Sabes dónde queda la estación de tren?"
      },
      fr: {
        natural: "Bonjour, comment allez-vous ? Pourriez-vous m'aider à trouver la gare ?",
        formal: "Bonjour, comment vous portez-vous ? Auriez-vous l'obligeance de m'indiquer la gare ?",
        casual: "Salut ! Ça va ? Tu sais où est la gare s'il te plaît ?"
      },
      de: {
        natural: "Guten Morgen, wie geht es Ihnen? Könnten Sie mir bitte helfen, den Bahnhof zu finden?",
        formal: "Guten Morgen. Wie geht es Ihnen? Dürfte ich Sie bitten, mir den Weg zum Bahnhof zu zeigen?",
        casual: "Morgen, wie geht's? Kannst du mir kurz zeigen, wo der Bahnhof ist?"
      },
      hi: {
        natural: "सुप्रभात, आप कैसे हैं? क्या आप कृपया मुझे रेलवे स्टेशन ढूँढने में मदद कर सकते हैं?",
        formal: "सुप्रभात! आप कैसे हैं? कृपया मुझे रेलवे स्टेशन का मार्ग बताने की कृपा करें।",
        casual: "गुड मॉर्निंग, कैसे हो? ज़रा ट्रेन स्टेशन का रास्ता बताओगे?",
        roman: "Suprabhat, aap kaise hain? Kya aap kripaya mujhe railway station dhoondhne mein madad kar sakte hain?"
      },
      ja: {
        natural: "おはようございます、お元気ですか？駅を見つけるのを手伝っていただけますか？",
        formal: "おはようございます。ご機嫌いかがでしょうか。恐れ入りますが、駅への道をご案内いただけますか。",
        casual: "おはよう、元気？駅の場所を教えてもらえる？",
        roman: "Ohayō gozaimasu, ogenki desu ka? Eki o mitsukeru no o tetsudatte itadakemasu ka?"
      },
      ko: {
        natural: "좋은 아침이에요, 잘 지내시나요? 기차역을 찾는 것을 도와주시겠어요?",
        formal: "안녕하십니까, 평안하신지요? 실례지만 기차역 위치를 안내해 주실 수 있습니까?",
        casual: "좋은 아침! 잘 지내? 기차역 어디 있는지 알려줄래?",
        roman: "Joheun achimieyo, jal jinaesinayo? Gichayeogeul chatneun geoseul dowajusigesseoyo?"
      },
      ar: {
        natural: "صباح الخير، كيف حالك؟ هل يمكنك مساعدتي في العثور على محطة القطار من فضلك؟",
        formal: "صباح الخير، كيف حالكم؟ هل تتفضلون بإرشادي إلى محطة القطار؟",
        casual: "صباح النور، شلونك؟ ممكن تدلني على محطة القطار؟",
        roman: "Sabah al-khayr, kayfa haluk? Hal yumkinuka musa'adati fi al-'uthur 'ala mahattat al-qitar?"
      },
      pt: {
        natural: "Bom dia, como você está? Poderia me ajudar a encontrar a estação de trem?",
        formal: "Bom dia, como o senhor está? Poderia por gentileza me indicar a estação de trem?",
        casual: "Bom dia, tudo bem? Sabe onde fica a estação de trem?"
      },
      it: {
        natural: "Buongiorno, come stai? Potresti aiutarmi a trovare la stazione dei treni?",
        formal: "Buongiorno, come sta? Potrebbe gentilmente indicarmi la stazione ferroviaria?",
        casual: "Ciao, buongiorno! Come va? Sai dov'è la stazione?"
      },
      zh: {
        natural: "早上好，你好吗？请问你能帮我找到火车站吗？",
        formal: "早安，请问您近来可好？劳驾您指引一下去往火车站的方向。",
        casual: "早啊，最近好吗？能帮我指一下火车站怎么走吗？",
        roman: "Zǎoshang hǎo, nǐ hǎo ma? Qǐngwèn nǐ néng bāng wǒ zhǎodào huǒchēzhàn ma?"
      }
    }
  };

  // Word-level bilingual lexicon for arbitrary phrases & glossary breakdown
  const LEXICON = {
    hello: { pos: "intj", es: "hola", fr: "bonjour", de: "hallo", hi: "नमस्ते", ja: "こんにちは", ko: "안녕하세요", ar: "مرحبًا", pt: "olá", it: "ciao", zh: "你好" },
    hi: { pos: "intj", es: "hola", fr: "salut", de: "hallo", hi: "नमस्ते", ja: "やあ", ko: "안녕", ar: "أهلًا", pt: "oi", it: "ciao", zh: "嗨" },
    good: { pos: "adj", es: "bueno", fr: "bon", de: "gut", hi: "अच्छा", ja: "良い", ko: "좋은", ar: "جيد", pt: "bom", it: "buono", zh: "好" },
    great: { pos: "adj", es: "excelente", fr: "super", de: "großartig", hi: "शानदार", ja: "素晴らしい", ko: "훌륭한", ar: "رائع", pt: "ótimo", it: "ottimo", zh: "很棒" },
    morning: { pos: "noun", es: "mañana", fr: "matin", de: "Morgen", hi: "सुबह", ja: "朝", ko: "아침", ar: "صباح", pt: "manhã", it: "mattina", zh: "早上" },
    today: { pos: "adv", es: "hoy", fr: "aujourd'hui", de: "heute", hi: "आज", ja: "今日", ko: "오늘", ar: "اليوم", pt: "hoje", it: "oggi", zh: "今天" },
    thank: { pos: "verb", es: "gracias", fr: "merci", de: "danke", hi: "धन्यवाद", ja: "ありがとう", ko: "감사", ar: "شكرًا", pt: "obrigado", it: "grazie", zh: "谢谢" },
    thanks: { pos: "noun", es: "gracias", fr: "merci", de: "danke", hi: "धन्यवाद", ja: "ありがとう", ko: "감사합니다", ar: "شكرًا", pt: "obrigado", it: "grazie", zh: "谢谢" },
    please: { pos: "adv", es: "por favor", fr: "s'il vous plaît", de: "bitte", hi: "कृपया", ja: "お願いします", ko: "제발", ar: "من فضلك", pt: "por favor", it: "per favore", zh: "请" },
    help: { pos: "verb", es: "ayudar", fr: "aider", de: "helfen", hi: "मदद", ja: "手伝う", ko: "돕다", ar: "مساعدة", pt: "ajudar", it: "aiutare", zh: "帮助" },
    recommend: { pos: "verb", es: "recomendar", fr: "recommander", de: "empfehlen", hi: "सुझाना", ja: "おすすめ", ko: "추천", ar: "ترشيح", pt: "recomendar", it: "consigliare", zh: "推荐" },
    local: { pos: "adj", es: "local", fr: "local", de: "lokal", hi: "स्थानीय", ja: "地元の", ko: "로컬", ar: "محلي", pt: "local", it: "locale", zh: "本地" },
    coffee: { pos: "noun", es: "café", fr: "café", de: "Kaffee", hi: "कॉफ़ी", ja: "コーヒー", ko: "커피", ar: "قهوة", pt: "café", it: "caffè", zh: "咖啡" },
    shop: { pos: "noun", es: "tienda", fr: "boutique", de: "Laden", hi: "दुकान", ja: "店", ko: "가게", ar: "متجر", pt: "loja", it: "negozio", zh: "店" },
    near: { pos: "prep", es: "cerca de", fr: "près de", de: "nahe", hi: "के पास", ja: "近く", ko: "근처", ar: "بالقرب من", pt: "perto de", it: "vicino", zh: "附近" },
    museum: { pos: "noun", es: "museo", fr: "musée", de: "Museum", hi: "संग्रहालय", ja: "博物館", ko: "박물관", ar: "متحف", pt: "museu", it: "museo", zh: "博物馆" },
    train: { pos: "noun", es: "tren", fr: "train", de: "Zug", hi: "ट्रेन", ja: "電車", ko: "기차", ar: "قطار", pt: "trem", it: "treno", zh: "火车" },
    station: { pos: "noun", es: "estación", fr: "gare", de: "Bahnhof", hi: "स्टेशन", ja: "駅", ko: "역", ar: "محطة", pt: "estação", it: "stazione", zh: "站" },
    project: { pos: "noun", es: "proyecto", fr: "projet", de: "Projekt", hi: "प्रोजेक्ट", ja: "プロジェクト", ko: "프로젝트", ar: "مشروع", pt: "projeto", it: "progetto", zh: "项目" },
    timeline: { pos: "noun", es: "cronograma", fr: "calendrier", de: "Zeitplan", hi: "समय-सीमा", ja: "スケジュール", ko: "일정", ar: "الجدول الزمني", pt: "cronograma", it: "pianificazione", zh: "时间表" },
    milestones: { pos: "noun", es: "hitos", fr: "jalons", de: "Meilensteine", hi: "पड़ाव", ja: "マイルストーン", ko: "마일스톤", ar: "معالم", pt: "marcos", it: "tappe", zh: "里程碑" },
    review: { pos: "verb", es: "revisar", fr: "examiner", de: "prüfen", hi: "समीक्षा", ja: "確認", ko: "검토", ar: "مراجعة", pt: "revisar", it: "esaminare", zh: "回顾" },
    music: { pos: "noun", es: "música", fr: "musique", de: "Musik", hi: "संगीत", ja: "音楽", ko: "음악", ar: "موسيقى", pt: "música", it: "musica", zh: "音乐" },
    speech: { pos: "noun", es: "habla", fr: "parole", de: "Sprache", hi: "आवाज़", ja: "音声", ko: "음성", ar: "كلام", pt: "fala", it: "parlato", zh: "语音" },
    model: { pos: "noun", es: "modelo", fr: "modèle", de: "Modell", hi: "मॉडल", ja: "モデル", ko: "모델", ar: "نموذج", pt: "modelo", it: "modello", zh: "模型" },
    artificial: { pos: "adj", es: "artificial", fr: "artificielle", de: "künstlich", hi: "कृत्रिम", ja: "人工", ko: "인공", ar: "اصطناعي", pt: "artificial", it: "artificiale", zh: "人工" },
    intelligence: { pos: "noun", es: "inteligencia", fr: "intelligence", de: "Intelligenz", hi: "बुद्धिमत्ता", ja: "知能", ko: "지능", ar: "ذكاء", pt: "inteligência", it: "intelligenza", zh: "智能" },
    translates: { pos: "verb", es: "traduce", fr: "traduit", de: "übersetzt", hi: "अनुवाद करता है", ja: "翻訳する", ko: "번역한다", ar: "يترجم", pt: "traduz", it: "traduce", zh: "翻译" },
    generates: { pos: "verb", es: "genera", fr: "génère", de: "erzeugt", hi: "बनाता है", ja: "生成する", ko: "생성한다", ar: "يولد", pt: "gera", it: "genera", zh: "生成" },
    time: { pos: "noun", es: "tiempo", fr: "temps", de: "Zeit", hi: "समय", ja: "時間", ko: "시간", ar: "وقت", pt: "tempo", it: "tempo", zh: "时间" },
    real: { pos: "adj", es: "real", fr: "réel", de: "echt", hi: "वास्तविक", ja: "リアルタイム", ko: "실제", ar: "فعلي", pt: "real", it: "reale", zh: "实时" },
    love: { pos: "verb", es: "amor", fr: "amour", de: "Liebe", hi: "प्यार", ja: "愛", ko: "사랑", ar: "حب", pt: "amor", it: "amore", zh: "爱" },
    world: { pos: "noun", es: "mundo", fr: "monde", de: "Welt", hi: "दुनिया", ja: "世界", ko: "세계", ar: "عالم", pt: "mundo", it: "mondo", zh: "世界" },
    friend: { pos: "noun", es: "amigo", fr: "ami", de: "Freund", hi: "दोस्त", ja: "友達", ko: "친구", ar: "صديق", pt: "amigo", it: "amico", zh: "朋友" },
    water: { pos: "noun", es: "agua", fr: "eau", de: "Wasser", hi: "पानी", ja: "水", ko: "물", ar: "ماء", pt: "água", it: "acqua", zh: "水" },
    food: { pos: "noun", es: "comida", fr: "nourriture", de: "Essen", hi: "खाना", ja: "食べ物", ko: "음식", ar: "طعام", pt: "comida", it: "cibo", zh: "食物" },
    where: { pos: "adv", es: "dónde", fr: "où", de: "wo", hi: "कहाँ", ja: "どこ", ko: "어디", ar: "أين", pt: "onde", it: "dove", zh: "哪里" },
    how: { pos: "adv", es: "cómo", fr: "comment", de: "wie", hi: "कैसे", ja: "どう", ko: "어떻게", ar: "كيف", pt: "como", it: "come", zh: "怎么" },
    welcome: { pos: "intj", es: "bienvenido", fr: "bienvenue", de: "willkommen", hi: "स्वागत है", ja: "ようこそ", ko: "환영합니다", ar: "أهلاً وسهلاً", pt: "bem-vindo", it: "benvenuto", zh: "欢迎" }
  };

  let currentTone = "natural";
  let speechRate = 1.0;
  let showAlternate = false;
  let historyFilter = "all";
  let historyItems = [];
  let lastResult = null;
  let recognition = null;

  function normalizeKey(str) {
    return str
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function detectLanguage(text) {
    if (!text.trim()) return "en";
    if (/[\u0900-\u097F]/.test(text)) return "hi";
    if (/[\u3040-\u30FF]/.test(text)) return "ja";
    if (/[\uAC00-\uD7AF]/.test(text)) return "ko";
    if (/[\u0600-\u06FF]/.test(text)) return "ar";
    if (/[\u4E00-\u9FFF]/.test(text)) return "zh";
    if (/[¿¡ñ]|(\b(hola|gracias|museo|cerca|estación)\b)/i.test(text)) return "es";
    if (/[çœ]|(\b(bonjour|merci|musée|gare|avec)\b)/i.test(text)) return "fr";
    if (/[ßäöü]|(\b(hallo|danke|bahnhof|und|ich)\b)/i.test(text)) return "de";
    if (/[ãõ]|(\b(olá|obrigado|você|trem)\b)/i.test(text)) return "pt";
    if (/(\b(ciao|grazie|stazione|buongiorno)\b)/i.test(text)) return "it";
    return "en";
  }

  function reverseLookupEnglish(text, srcLang) {
    const norm = normalizeKey(text);
    for (const [enKey, langs] of Object.entries(PARALLEL_CORPUS)) {
      const entry = langs[srcLang];
      if (!entry) continue;
      for (const variant of [entry.natural, entry.formal, entry.casual]) {
        if (variant && normalizeKey(variant) === norm) {
          return enKey;
        }
      }
    }
    return null;
  }

  function translateText(rawText, srcSel, tgtLang, tone) {
    const trimmed = rawText.trim();
    if (!trimmed) {
      return {
        detected: srcSel === "auto" ? "en" : srcSel,
        output: "",
        alt: "",
        roman: "",
        modeLabel: "Ready",
        tokens: []
      };
    }

    const detected = srcSel === "auto" ? detectLanguage(trimmed) : srcSel;
    if (detected === tgtLang) {
      return {
        detected,
        output: trimmed,
        alt: trimmed,
        roman: "",
        modeLabel: "Same Language",
        tokens: buildGlossary(trimmed, detected, tgtLang)
      };
    }

    // Check exact corpus match (either from English directly, or pivoted from another language)
    let enKey = detected === "en" ? normalizeKey(trimmed) : reverseLookupEnglish(trimmed, detected);
    if (enKey && PARALLEL_CORPUS[enKey]) {
      if (tgtLang === "en") {
        const prettyEn = enKey.charAt(0).toUpperCase() + enKey.slice(1) + ".";
        return {
          detected,
          output: prettyEn,
          alt: prettyEn,
          roman: "",
          modeLabel: "Curated Parallel Match",
          tokens: buildGlossary(enKey, "en", "en")
        };
      }
      const entry = PARALLEL_CORPUS[enKey][tgtLang];
      if (entry) {
        const chosenTone = tone === "technical" ? "formal" : tone;
        const primary = entry[chosenTone] || entry.natural;
        const alt = chosenTone === "formal" ? entry.natural : entry.formal || entry.casual;
        return {
          detected,
          output: primary,
          alt,
          roman: entry.roman || "",
          modeLabel: `Curated (${tone})`,
          tokens: buildGlossary(enKey, "en", tgtLang)
        };
      }
    }

    // Fallback: Lexicon word-by-word translation with punctuation preservation
    const words = trimmed.split(/\s+/);
    const translatedParts = [];
    const tokens = [];

    words.forEach((rawWord) => {
      const match = rawWord.match(/^([^\p{L}\p{N}]*)([\p{L}\p{N}'-]+)([^\p{L}\p{N}]*)$/u);
      if (!match) {
        translatedParts.push(rawWord);
        return;
      }
      const [, pre, core, post] = match;
      const lower = core.toLowerCase();
      let translated = core;
      let pos = "word";

      if (detected === "en" && LEXICON[lower] && LEXICON[lower][tgtLang]) {
        translated = LEXICON[lower][tgtLang];
        pos = LEXICON[lower].pos;
      } else if (detected !== "en") {
        // Attempt reverse lookup from lexicon into English or target
        for (const [enWord, map] of Object.entries(LEXICON)) {
          if (map[detected] && map[detected].toLowerCase() === lower) {
            translated = tgtLang === "en" ? enWord : map[tgtLang] || enWord;
            pos = map.pos;
            break;
          }
        }
      }

      if (core[0] === core[0].toUpperCase() && /^[a-z]/i.test(translated)) {
        translated = translated[0].toUpperCase() + translated.slice(1);
      }

      translatedParts.push(`${pre}${translated}${post}`);
      if (tokens.length < 14) {
        tokens.push({ src: core, pos, tgt: translated });
      }
    });

    const joined = translatedParts.join(" ");
    const prefixNote = tone === "formal" && tgtLang === "es" ? "Por favor: " : "";
    return {
      detected,
      output: `${prefixNote}${joined}`,
      alt: joined,
      roman: "",
      modeLabel: "Lexicon Composition",
      tokens
    };
  }

  function buildGlossary(text, srcLang, tgtLang) {
    const words = normalizeKey(text).split(/\s+/).filter(Boolean);
    const result = [];
    const seen = new Set();
    words.forEach((w) => {
      if (seen.has(w) || result.length >= 12) return;
      seen.add(w);
      if (LEXICON[w]) {
        result.push({
          src: w,
          pos: LEXICON[w].pos,
          tgt: tgtLang === "en" ? w : LEXICON[w][tgtLang] || w
        });
      }
    });
    if (result.length === 0) {
      words.slice(0, 8).forEach((w) => result.push({ src: w, pos: "token", tgt: w }));
    }
    return result;
  }

  function renderGlossary(tokens) {
    const el = document.getElementById("trans-glossary-list");
    if (!el) return;
    if (!tokens || tokens.length === 0) {
      el.innerHTML = `<span class="muted">Type text above to inspect lexical token alignment.</span>`;
      return;
    }
    el.innerHTML = tokens
      .map(
        (t) => `
        <div class="glossary-token">
          <span class="glossary-pos">${t.pos}</span>
          <span class="glossary-src">${t.src}</span>
          <span class="glossary-tgt">→ ${t.tgt}</span>
        </div>`
      )
      .join("");
  }

  function renderHistory() {
    const el = document.getElementById("trans-history-list");
    if (!el) return;
    const filtered = historyFilter === "saved" ? historyItems.filter((h) => h.saved) : historyItems;

    if (filtered.length === 0) {
      el.innerHTML = `<span class="muted">${
        historyFilter === "saved" ? "No starred phrases yet. Click the star icon on a translation to save it." : "Recent translations will appear here."
      }</span>`;
      return;
    }

    el.innerHTML = "";
    filtered.slice(0, 20).forEach((item) => {
      const row = document.createElement("div");
      row.className = "history-item";
      row.innerHTML = `
        <div>
          <div class="history-item-title">${item.srcLang.toUpperCase()} → ${item.tgtLang.toUpperCase()} · <span class="muted">${item.tone}</span></div>
          <div class="history-item-sub">${item.source} ⇒ ${item.output}</div>
        </div>
        <button type="button" class="icon-btn small ${item.saved ? "starred" : ""}" title="Toggle saved">★</button>
      `;

      row.addEventListener("click", (e) => {
        if (e.target.closest("button")) {
          item.saved = !item.saved;
          saveHistoryToStorage();
          renderHistory();
          return;
        }
        document.getElementById("trans-source-input").value = item.source;
        document.getElementById("trans-target-lang").value = item.tgtLang;
        performTranslation();
      });
      el.appendChild(row);
    });
  }

  function saveHistoryToStorage() {
    try {
      localStorage.setItem("synthra-trans-history", JSON.stringify(historyItems.slice(0, 30)));
    } catch {
      // ignore storage quota errors
    }
  }

  function loadHistoryFromStorage() {
    try {
      const raw = localStorage.getItem("synthra-trans-history");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) historyItems = parsed;
      }
    } catch {
      historyItems = [];
    }
  }

  function updateCounts(text) {
    const chars = text.length;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    document.getElementById("trans-char-count").textContent = `${chars} / 2000 chars · ${words} word${words === 1 ? "" : "s"}`;
  }

  function performTranslation(recordHistory = false) {
    const input = document.getElementById("trans-source-input").value;
    const srcSel = document.getElementById("trans-source-lang").value;
    const tgtLang = document.getElementById("trans-target-lang").value;

    updateCounts(input);

    const res = translateText(input, srcSel, tgtLang, currentTone);
    lastResult = { ...res, source: input.trim(), tgtLang, tone: currentTone };

    const detectedName = (LANG_META[res.detected] || LANG_META.en).name;
    document.getElementById("trans-detected-badge").textContent =
      srcSel === "auto" ? `Detected: ${detectedName}` : `Source: ${detectedName}`;

    const outEl = document.getElementById("trans-target-output");
    outEl.textContent = res.output || "Translation will appear here...";
    outEl.dir = (LANG_META[tgtLang] && LANG_META[tgtLang].rtl) ? "rtl" : "ltr";

    const romanEl = document.getElementById("trans-transliteration");
    romanEl.textContent = res.roman ? `Pronunciation: ${res.roman}` : "";

    document.getElementById("trans-latency-badge").textContent = `Match: ${res.modeLabel}`;
    document.getElementById("trans-alt-text").textContent = res.alt || res.output;
    document.getElementById("trans-alt-box").classList.toggle("hidden", !showAlternate || !res.alt);

    renderGlossary(res.tokens);

    if (recordHistory && input.trim()) {
      const exists = historyItems.find(
        (h) => h.source === input.trim() && h.tgtLang === tgtLang && h.tone === currentTone
      );
      if (!exists) {
        historyItems.unshift({
          source: input.trim(),
          output: res.output,
          srcLang: res.detected,
          tgtLang,
          tone: currentTone,
          saved: false
        });
        saveHistoryToStorage();
        renderHistory();
      }
    }
  }

  function speakText(text, langCode) {
    if (!text || !text.trim()) return;
    if (!("speechSynthesis" in window)) {
      window.SynthraApp?.showToast("Text-to-Speech is not supported in this browser");
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = (LANG_META[langCode] && LANG_META[langCode].bcp47) || "en-US";
    utter.rate = speechRate;
    window.speechSynthesis.speak(utter);
  }

  function toggleVoiceInput() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const micBtn = document.getElementById("trans-mic-btn");
    if (!SpeechRec) {
      window.SynthraApp?.showToast("Speech Recognition requires Chrome/Edge HTTPS or localhost");
      return;
    }
    if (recognition) {
      recognition.stop();
      return;
    }

    recognition = new SpeechRec();
    const srcLang = document.getElementById("trans-source-lang").value;
    recognition.lang = srcLang !== "auto" && LANG_META[srcLang] ? LANG_META[srcLang].bcp47 : "en-US";
    recognition.interimResults = true;

    micBtn.classList.add("listening");
    window.SynthraApp?.showToast("Listening... speak now");

    recognition.onresult = (e) => {
      const transcript = Array.from(e.results)
        .map((r) => r[0].transcript)
        .join(" ");
      document.getElementById("trans-source-input").value = transcript;
      performTranslation(false);
    };

    recognition.onerror = () => {
      window.SynthraApp?.showToast("Microphone access denied or unavailable");
    };

    recognition.onend = () => {
      micBtn.classList.remove("listening");
      recognition = null;
      performTranslation(true);
    };

    recognition.start();
  }

  function initTranslatorTab() {
    loadHistoryFromStorage();

    // Quick sample pills
    const samplesEl = document.getElementById("trans-samples");
    QUICK_SAMPLES.forEach((s) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip-btn";
      btn.textContent = s.label;
      btn.addEventListener("click", () => {
        document.getElementById("trans-source-input").value = s.text;
        performTranslation(true);
      });
      samplesEl.appendChild(btn);
    });

    const inputEl = document.getElementById("trans-source-input");
    const srcSel = document.getElementById("trans-source-lang");
    const tgtSel = document.getElementById("trans-target-lang");

    let debounceTimer = null;
    inputEl.addEventListener("input", () => {
      clearTimeout(debounceTimer);
      performTranslation(false);
      debounceTimer = setTimeout(() => performTranslation(true), 900);
    });

    srcSel.addEventListener("change", () => performTranslation(true));
    tgtSel.addEventListener("change", () => performTranslation(true));

    document.getElementById("trans-swap-btn").addEventListener("click", () => {
      const currentDetected = lastResult ? lastResult.detected : "en";
      const prevSrc = srcSel.value === "auto" ? currentDetected : srcSel.value;
      const prevTgt = tgtSel.value;

      srcSel.value = prevTgt;
      tgtSel.value = prevSrc;
      if (lastResult && lastResult.output) {
        inputEl.value = lastResult.output;
      }
      performTranslation(true);
    });

    document.querySelectorAll("#trans-tone-group .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#trans-tone-group .pill-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        currentTone = btn.dataset.tone;
        performTranslation(true);
      });
    });

    document.getElementById("trans-clear-btn").addEventListener("click", () => {
      inputEl.value = "";
      performTranslation(false);
      inputEl.focus();
    });

    document.getElementById("trans-copy-btn").addEventListener("click", () => {
      if (lastResult && lastResult.output) {
        window.SynthraApp?.copyText(lastResult.output, "Copied translation");
      }
    });

    document.getElementById("trans-save-btn").addEventListener("click", () => {
      if (!lastResult || !lastResult.source) return;
      let existing = historyItems.find(
        (h) => h.source === lastResult.source && h.tgtLang === lastResult.tgtLang && h.tone === lastResult.tone
      );
      if (!existing) {
        existing = {
          source: lastResult.source,
          output: lastResult.output,
          srcLang: lastResult.detected,
          tgtLang: lastResult.tgtLang,
          tone: lastResult.tone,
          saved: true
        };
        historyItems.unshift(existing);
      } else {
        existing.saved = !existing.saved;
      }
      saveHistoryToStorage();
      renderHistory();
      window.SynthraApp?.showToast(existing.saved ? "Saved to phrasebook" : "Removed from saved");
    });

    document.getElementById("trans-speak-source-btn").addEventListener("click", () => {
      const lang = lastResult ? lastResult.detected : "en";
      speakText(inputEl.value, lang);
    });

    document.getElementById("trans-speak-target-btn").addEventListener("click", () => {
      if (lastResult && lastResult.output) {
        speakText(lastResult.output, lastResult.tgtLang);
      }
    });

    document.getElementById("trans-speed-btn").addEventListener("click", (e) => {
      speechRate = speechRate === 1.0 ? 0.8 : 1.0;
      e.target.textContent = `${speechRate.toFixed(1)}x`;
    });

    document.getElementById("trans-mic-btn").addEventListener("click", toggleVoiceInput);

    document.getElementById("trans-alt-btn").addEventListener("click", (e) => {
      showAlternate = !showAlternate;
      e.target.textContent = showAlternate ? "Hide alternate phrasing" : "Show alternate phrasing";
      document.getElementById("trans-alt-box").classList.toggle("hidden", !showAlternate);
    });

    document.getElementById("trans-filter-all").addEventListener("click", (e) => {
      historyFilter = "all";
      e.target.classList.add("active");
      document.getElementById("trans-filter-saved").classList.remove("active");
      renderHistory();
    });

    document.getElementById("trans-filter-saved").addEventListener("click", (e) => {
      historyFilter = "saved";
      e.target.classList.add("active");
      document.getElementById("trans-filter-all").classList.remove("active");
      renderHistory();
    });

    document.getElementById("trans-clear-history").addEventListener("click", () => {
      historyItems = [];
      saveHistoryToStorage();
      renderHistory();
      window.SynthraApp?.showToast("Translation history cleared");
    });

    performTranslation(true);
    renderHistory();
  }

  document.addEventListener("DOMContentLoaded", initTranslatorTab);
})();
