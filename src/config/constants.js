// ====================================
// CONSTANTS - Configuration & Settings
// ====================================

module.exports = {
  // Business Information
  BUSINESS: {
    NAME: process.env.BUSINESS_NAME || 'كابينة العدوي',
    PHONE: process.env.PHONE_NUMBER || '01144003490',
    LOCATION: 'مصر - القاهرة',
    WORKING_HOURS: 'من 9 صباحاً حتى 10 مساءً - يومياً',
    SERVICES: [
      'دهانات كاملة للسيارات',
      'تلميع وسحق الخدوش',
      'رش جنوط',
      'دهانات متراليك وبيرل',
      'خدمات ورش التجهيز'
    ]
  },

  // Intent Categories
  INTENTS: {
    GREETING: 'greeting',
    PRICING: 'pricing',
    BOOKING: 'booking',
    SERVICES: 'services',
    LOCATION: 'location',
    HOURS: 'hours',
    CONTACT: 'contact',
    COMPLAINT: 'complaint',
    THANKS: 'thanks',
    UNCLEAR: 'unclear',
    GOODBYE: 'goodbye',
    WORKSHOP_INQUIRY: 'workshop_inquiry',
    PAINT_TYPES: 'paint_types'
  },

  // Entity Types
  ENTITIES: {
    CAR_BRAND: 'car_brand',
    CAR_MODEL: 'car_model',
    PAINT_TYPE: 'paint_type',
    SERVICE_TYPE: 'service_type',
    PHONE_NUMBER: 'phone_number',
    PRICE: 'price',
    DATE: 'date',
    TIME: 'time',
    LOCATION: 'location'
  },

  // Sentiment Levels
  SENTIMENT: {
    VERY_POSITIVE: 'very_positive',
    POSITIVE: 'positive',
    NEUTRAL: 'neutral',
    NEGATIVE: 'negative',
    VERY_NEGATIVE: 'very_negative'
  },

  // Conversation States
  STATES: {
    INITIAL: 'initial',
    GREETING: 'greeting',
    INQUIRY: 'inquiry',
    INFORMATION_GATHERING: 'information_gathering',
    CLARIFICATION: 'clarification',
    PROVIDING_INFO: 'providing_info',
    BOOKING: 'booking',
    COMPLAINT_HANDLING: 'complaint_handling',
    CLOSING: 'closing',
    ENDED: 'ended'
  },

  // Response Templates
  TEMPLATES: {
    GREETING: [
      'أهلاً بيك 👋 نورت كابينة العدوي!',
      'مرحباً! إزيك؟ نورت كابينة العدوي 🎨',
      'أهلاً وسهلاً 👋 كابينة العدوي في خدمتك'
    ],
    FALLBACK: [
      'عذراً، ممكن توضح أكتر؟',
      'مش متأكد إني فهمت قصدك، ممكن تقول بطريقة تانية؟',
      'آسف، مش فاهم قصدك بالضبط. ممكن تشرح أكتر؟'
    ],
    CLOSING: [
      'شكراً ليك! لو محتاج أي حاجة احنا هنا 🙏',
      'تمام! يسعدنا نخدمك في أي وقت 👍',
      'العفو! نورت كابينة العدوي ✨'
    ]
  },

  // Pricing Information
  PRICING: {
    'رش عربية كاملة': {
      price: '4000 جنيه',
      includes: ['رش', 'بوية', 'سحق', 'تلميع']
    },
    'رش جنط': {
      price: 'من 200 جنيه',
      includes: ['رش', 'دهان']
    },
    'تلميع كامل': {
      price: '800-1200 جنيه',
      includes: ['تلميع', 'بوليش']
    },
    'سحق خدوش': {
      price: 'من 300 جنيه حسب العمق',
      includes: ['سحق', 'معجون']
    },
    'دهان بارتشن': {
      price: 'حسب الحجم من 500 جنيه',
      includes: ['دهان جزء محدد']
    }
  },

  // Paint Types
  PAINT_TYPES: {
    'متراليك': 'دهان لامع بلمعة معدنية',
    'بيرل': 'دهان بيرلي بلمعة لؤلؤية',
    'سوليد': 'دهان عادي بدون لمعة',
    'ميكا': 'دهان بلمعة خفيفة'
  },

  // Car Brands (Egyptian Market)
  CAR_BRANDS: [
    'تويوتا', 'هيونداي', 'شيفروليه', 'كيا', 'نيسان',
    'هوندا', 'ميتسوبيشي', 'سوزوكي', 'رينو', 'بيجو',
    'سيات', 'سكودا', 'فولكس', 'فيات', 'أوبل',
    'مرسيدس', 'بي ام', 'اودي', 'فورد', 'مازدا'
  ],

  // Session Configuration
  SESSION: {
    TTL: parseInt(process.env.SESSION_TTL) || 3600, // 1 hour
    MAX_CONTEXT: parseInt(process.env.MAX_CONTEXT_MESSAGES) || 10,
    IDLE_TIMEOUT: 1800 // 30 minutes
  },

  // Rate Limiting
  RATE_LIMIT: {
    WINDOW_MS: 60000, // 1 minute
    MAX_REQUESTS: 30
  },

  // Features Toggle
  FEATURES: {
    ANALYTICS: process.env.ENABLE_ANALYTICS === 'true',
    SENTIMENT_ANALYSIS: process.env.ENABLE_SENTIMENT_ANALYSIS === 'true',
    CONTEXT_TRACKING: process.env.ENABLE_CONTEXT_TRACKING === 'true',
    AI_RESPONSES: process.env.ENABLE_AI_RESPONSES !== 'false' // default true
  },

  // API Endpoints
  FACEBOOK: {
    API_VERSION: 'v18.0',
    GRAPH_URL: 'https://graph.facebook.com'
  },

  // Logging
  LOG: {
    LEVEL: process.env.LOG_LEVEL || 'info',
    MAX_SIZE: '10m',
    MAX_FILES: 7
  }
};
