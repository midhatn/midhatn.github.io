import type { StackLayerId } from '../data/projects';

export const arProjects: Record<
  string,
  { nameAccent: string; category: string; hook: string; description: string; metricLabels: string[]; tags: string[]; linkLabels: string[]; artifactSub: string }
> = {
  harmony: {
    nameAccent: 'في جيبك.',
    category: 'ذكاء على الجهاز · شريحة Snapdragon العصبية',
    hook: 'نموذج بـ55 مليار معامل، يعمل أصلاً على وحدة المعالجة العصبية في جيبك.',
    description:
      'ثلاثة مستودعات، حزمة واحدة: محرّك مكتوب يدوياً بلغة تجميع \u2066Hexagon v81/v79 VLIW\u2069 و\u2066HVX/HMX\u2069، وسلسلة تكميم \u2066FITQ\u2069، وعميل \u2066Android 16\u2069 بلا أي تتبّع. يعمل \u2066Qwen4-35B-A3B\u2069 بالكامل على الجهاز، ويقدّم واجهة API متوافقة مع OpenAI على localhost لكل ما تبقّى في هاتفك.',
    metricLabels: ['معامل على هاتف', 'توكن/ثانية، ما قبل التوليد الدافئ، NPU منفرد (قياس ذاتي)', 'اختبار وحدة مضيف ناجح'],
    tags: ['تجميع Hexagon v81/v79', 'HVX · HMX', 'FITQ', 'Android 16', 'Jetpack Compose', 'Qwen4-35B-A3B'],
    linkLabels: ['المحرّك', 'تطبيق أندرويد', 'الأوزان'],
    artifactSub: '8× HVX · 8 MiB VTCM · 55.48B معامل',
  },
  voltasm: {
    nameAccent: 'تحت المُصرِّف.',
    category: 'ذكاء على مستوى الآلة · NVIDIA Volta',
    hook: 'محرّك استدلال لنماذج لغوية بلغة التجميع الخالصة. بلا C. بلا CUDA. بلا أعذار.',
    description:
      'ملف ELF ساكن بحجم \u20662.06\u00A0MiB\u2069 يقود بطاقة Tesla V100 أو اثنتين عبر استدعاءات Linux الخام، و204 نوى Volta SASS مُجمَّعة يدوياً فوق NVLink. يشغّل \u2066Qwen3.8-27B\u2069 — برؤية أصلية وفكّ تشفير تخميني — ويأتي مع مُجمِّع SASS وفاكّ ترميز ومُدقّق مخاطر خاص به.',
    metricLabels: ['ملف ELF ساكن x86-64', 'نواة SASS مُجمَّعة يدوياً', 'C أو libc أو CUDA أو cuBLAS أو NCCL'],
    tags: ['x86-64 NASM', 'Volta SM70 SASS', 'NVLink 2.0', 'Qwen3.8-27B', 'استدعاءات Linux الخام'],
    linkLabels: ['المصدر', 'أوزان Diamond'],
    artifactSub: 'NVLink 2.0 · 110,176 خانة SASS',
  },
  phoenix: {
    nameAccent: 'بالأدلة.',
    category: 'أمن العتاد · AMD XDNA1 NPU',
    hook: 'تشفير بعد-كمومي على وحدة NPU لحاسوب محمول — مع تدقيق علني مرفق.',
    description:
      'معايير \u2066FIPS\u00A0202\u00A0(SHA-\u20603/SHAKE)\u2069 و\u2066FIPS\u00A0203\u00A0(ML-\u2060KEM)\u2069 و\u2066FIPS\u00A0204\u00A0(ML-\u2060DSA)\u2069 مُنقولة إلى مصفوفة \u2066AMD\u00A0XDNA\u00A01\u00A0/\u00A0AIE2\u2069 المكانية. يتعامل المستودع مع التحقق كجزء من المنتج: 857 حالة اختبار عتاد مُسجَّلة كإبلاغ ذاتي، وتدقيق جنائي علني يعزل مرحلتين من أصل 42. أما شقيقه \u2066SDR/DSP\u2069 فيدفع \u20667.46\u00A0Msps\u2069 من إشارات I/Q حقيقية عبر وحدة NPU بقدرة \u206610\u00A0TOPS\u2069.',
    metricLabels: ['حالة PQC (إبلاغ ذاتي، 24 بوابة)', 'اختبار انحدار SDR/DSP ناجح', 'I/Q حقيقية عبر NPU بقدرة \u206610\u00A0TOPS\u2069'],
    tags: ['AMD XDNA1 · AIE2', 'MLIR-AIE · IRON', 'FIPS 202/203/204', 'ML-KEM · ML-DSA', 'تدقيق علني'],
    linkLabels: ['المصدر', 'مجموعة SDR / DSP', 'الواجهة'],
    artifactSub: '20 نواة · 857 حالة إبلاغ ذاتي · تدقيق علني',
  },
  quantum: {
    nameAccent: 'Metal Palace.',
    category: 'عتاد كمومي · كهرومغناطيسية حسابية',
    hook: 'من تصميم الكيوبت إلى النمط الذاتي — جسر مفتوح إلى AWS Palace.',
    description:
      'إضافة مُصيِّر AWS Palace مفتوحة ومجانية لـQiskit Metal وpyEPR. صمّم شريحة كمومية فائقة التوصيل، وشغّل محاكاة النمط الذاتي أو الكهروستاتيكية أو المغناطيسية أو الاستجابة المُقادة بعناصر Nedelec منحنية وتحسين شبكي تكيّفي (AMR)، ثم مرّر الحقول مباشرةً إلى تحليل مشاركة الطاقة. مع تنفيذ MPI على CPU/GPU.',
    metricLabels: ['صيغ فيزيائية في Palace', 'رتب عنصر Nedelec المنحني', 'CPU + GPU · مفتوح المصدر'],
    tags: ['AWS Palace', 'Qiskit Metal', 'pyEPR', 'كهرومغناطيسية بالعناصر المنتهية', 'كيوبتات فائقة التوصيل', 'Python'],
    linkLabels: ['المصدر'],
    artifactSub: 'Nedelec FEM · AMR · TLS فاقد',
  },
  erdos: {
    nameAccent: 'بلا Sorry.',
    category: 'رياضيات صورية · Lean 4',
    hook: 'أسئلة إردوش #415 الثلاثة، مُصاغةً في Lean 4 — بلا sorry وبلا native_decide.',
    description:
      'صياغة ذاتية الاكتفاء في Lean 4 من 7,778 سطراً تحسم أسئلة مسألة إردوش #415 الثلاثة حول أنماط ترتيب قيم دالة توتنت المتتالية، بما في ذلك شهادة مُتحقَّق منها بالنواة عند n = 826. مبنية على نتائج إردوش (1936) وبولاك–بومرانس–تريفينيو (2013) وتشوجيكي (2026)؛ كل مبرهنة هنا يتحقق منها نواة Lean، لا الثقة.',
    metricLabels: ['sorry عبر 7,778 سطراً', 'وحدات Lean 4، كلها مُتحقَّق منها بالنواة', 'أسئلة مُصاغة'],
    tags: ['Lean 4', 'Mathlib', 'نظرية الأعداد التحليلية', 'دالة توتنت', 'إردوش #415', 'مُتحقَّق منه بالنواة'],
    linkLabels: ['المصدر'],
    artifactSub: 'φ(823) > φ(824) > φ(825) > φ(826)',
  },
  paths: {
    nameAccent: 'أقصر المسارات.',
    category: 'حوسبة عالية الأداء · محركات مسارات على CPU',
    hook: 'مليون حافة. 8 ميلي ثانية. ثلاثة ملفات.',
    description:
      'محرّك مسارات أقصر بلغة C++23 مبني على اكتشاف التعارضات \u2066AVX-512\u00A0VPCONFLICTD\u2069، وكومة جذرية بلا تفرّعات، و\u2066Δ-stepping\u2069 متوازٍ بلا أقفال. على \u2066Ryzen\u00A09\u00A07940HS\u2069 يحلّ رسماً بمليون حافة في \u20667.998\u00A0ms\u2069 — أسرع \u20664.33×\u2069 من Dijkstra المحسّن بلغة C++ — ويتفوّق على نواة \u2066C-HD\u2069 في \u2066RTX\u00A04070\u2069 حتى 200 ألف حافة. ملاحظة صادقة: \u2066Δ-stepping\u2069 المضبوط على GPU لا يزال يفوز في زمن الاستجابة الخام عند 100 ألف؛ المغزى هو مدى اقتراب CPU.',
    metricLabels: ['لرسم بمليون حافة (قياس ذاتي)', 'أسرع من Dijkstra المحسّن بـC++', 'حافة حيث يتفوّق CPU على RTX 4070 C-HD'],
    tags: ['C++23', 'AVX-512CD', 'OpenMP', 'Δ-stepping بلا أقفال', 'كومة جذرية', 'إعادة ترتيب واعية بالذاكرة'],
    linkLabels: ['المصدر'],
    artifactSub: 'مليون حافة · \u20667.998 ms\u2069 · تسريع \u20664.33×\u2069',
  },
};

export const arStack: Record<StackLayerId, { name: string; short: string; tagline: string; description: string; projectLabels: string[] }> = {
  quantum: {
    name: 'الكمّ والأجهزة',
    short: 'الكمّ',
    tagline: 'ابدأ من الإلكترون.',
    description:
      'قبل الكود، هناك جهاز: كيوبت فائق التوصيل، أو وصلة نفق، أو فوتون على دليل موجي. أنمذج الفيزياء وأبني الجسور التي تتيح للمصممين محاكاتها.',
    projectLabels: ['Quantum Metal Palace', 'C-NIPDC-QTCAD'],
  },
  silicon: {
    name: 'السيليكون والمسرّعات',
    short: 'السيليكون',
    tagline: 'حوّل العتاد الغريب إلى هدف.',
    description:
      'وحدات NPU وشرائح الهواتف آلات غريبة ومغلقة. أعيّن التشفير بعد-الكمومي ومعالجة الإشارات ونماذج الـ35 مليار معامل مباشرةً على ذاكرتها المحلية ومحركاتها المتجهة ومسارات DMA.',
    projectLabels: ['Harmony', 'Phoenix PQC'],
  },
  machine: {
    name: 'الآلة ولغة التجميع',
    short: 'الآلة',
    tagline: 'خاطب المعدن بلغته.',
    description:
      'حين يعترض المُصرِّف الطريق، أكتب شفرة الآلة بنفسي: x86-64 NASM، وSASS الخاص بـVolta مُرمَّزاً يدوياً، واكتشاف تعارضات AVX-512. بلا CUDA، بلا libc، وبلا شبكة أمان.',
    projectLabels: ['voltasm', 'Supercharged Shortest Paths'],
  },
  systems: {
    name: 'الأنظمة والبراهين',
    short: 'الأنظمة',
    tagline: 'اجعلها سريعة. ثم اجعلها مؤكّدة.',
    description:
      'نوى موازنة أحمال لعناقيد MoE متعددة الـV100، وصياغة مُتحقَّق منها آلياً بـLean 4 لمسألة إردوش #415. أدوات مختلفة، والمعيار واحد: يجب أن يصمد كل شيء حتى القاع.',
    projectLabels: ['إردوش #415 بصيغة Lean 4', 'Volta MoE Lab'],
  },
  interface: {
    name: 'الواجهات والمنتج',
    short: 'الواجهات',
    tagline: 'أوصلها إلى أيدٍ بشرية.',
    description:
      'المحرّك الذي لا يستطيع أحد استخدامه لم يكتمل. أبني تطبيقات أندرويد والواجهات وواجهات API المحلية التي تحوّل التنفيذ على المعدن إلى شيء يمكنك التقاطه واستخدامه.',
    projectLabels: ['Harmony لأندرويد', 'واجهة Phoenix'],
  },
};

export const arArchive: Record<string, string> = {
  'phoenix-sdr-dsp': 'الشقيق البحثي لـPhoenix في SDR/DSP: 7.46 Msps من I/Q حقيقي، و34/34 اختباراً متعدد الخلفيات، وأساس PQC المحتفَظ به على AMD XDNA1.',
  'C-NIPDC-QTCAD': 'محاكٍ NEGF–Poisson للتحقق أولاً في أجهزة النفق الرنيني: بوابات توازن وثبات معياري وحفظ تيار وتقارب قبل ترقية أي نتيجة.',
  'volta-moe-lab': 'مختبر Mixture-of-Experts متعدد الـV100: موازنة أحمال مدمجة، وفتحات أجنبية مشتركة، ومرحّلات واعية بالطوبولوجيا، ونوى تفريغ هجين على sm_70.',
  'harmony-android': 'عميل Android 16 بلا تتبّع لـHarmony: نزّل وتحقّق وتحدّث مع Qwen4-35B على الجهاز، واعرض \u2066localhost :8080/v1\u2069 لبقية هاتفك.',
  'phoenix-npu-pqc-frontend': 'واجهة تفاعلية لمحرّك Phoenix PQC — شبكة النوى، وفراشات كثيرات الحدود، ومشغّل انحدار حيّ، مع إبقاء الادعاءات إلى جانب التدقيق.',
  'phoenix-sdr-dsp-frontend': 'شلال طيفي، ومحلّل كوكبة/EVM، واستوديو PQC لمجموعة Phoenix SDR/DSP.',
  'GA-2048': 'نسخة متصفّح مكتوبة من الصفر للعبة 2048، بُنيت خلال برنامج General Assembly للتطوير الويب. لا تزال قابلة للعب على GitHub Pages.',
  'GA-pro2': 'موقع React مبكّر مرح يجرّ صور قطط وكلاب عشوائية ونكات وأسئلة ثقافية من واجهات API عامة. مع ميزات مخفية.',
  'Speech2Speech-translator': 'تجربة مبكّرة لترجمة الكلام إلى كلام في المتصفّح، أُسِّست بـCreate React App.',
  cafex: 'تجربة تطبيق ويب مبكّرة بلغة Ruby، أُعيدت زيارتها لاحقاً مع واجهتها الخلفية بـJavaScript.',
  'ga-pro4-cafex-backend': 'الرفيق الخلفي بـJavaScript لمشروع Cafex، وأول درس في إطلاق فكرة full-stack من البداية إلى النهاية.',
};

export const arTicker = [
  'استدلال مجمّع يدوياً',
  'أنظمة NPU على الجهاز',
  'تشفير بعد-كمومي على السيليكون',
  'براهين يتحقق منها الحاسوب',
  'محركات مسارات AVX-512',
  'أندرويد · كوتلن · كومبوز',
  'أدوات عتاد كمومي',
];
