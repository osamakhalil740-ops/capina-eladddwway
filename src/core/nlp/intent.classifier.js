// ====================================
// INTENT CLASSIFIER - Message Intent Detection
// ====================================

const logger = require('../../services/logger.service');
const { INTENTS } = require('../../config/constants');

class IntentClassifier {
  constructor() {
    // Define intent patterns (Arabic and English)
    this.patterns = {
      [INTENTS.GREETING]: [
        /^(مرحب|هلا|السلام عليكم|صباح|مساء|أهلا|اهلا|هاي|هلو|hi|hello|hey)/i,
        /^(ازيك|عامل ايه|كيفك)/i
      ],

      [INTENTS.PRICING]: [
        /(السعر|الأسعار|اسعار|بكام|كام|التكلفة|تكلفة|price|cost|pricing)/i,
        /(سعر.*دهان|سعر.*رش|سعر.*تلميع)/i,
        /كام.*ال(دهان|رش|تلميع)/i
      ],

      [INTENTS.SERVICES]: [
        /(خدمات|خدمة|بتعملوا ايه|بتقدموا ايه|ايه اللي عندكم|services)/i,
        /(عايز اعرف|محتاج اعرف).*خدم/i,
        /انواع.*ال(دهان|خدمات)/i
      ],

      [INTENTS.BOOKING]: [
        /(حجز|احجز|عايز احجز|محتاج احجز|موعد|معاد|booking|reserve)/i,
        /(عايز|محتاج|ممكن).*(موعد|معاد|حجز)/i
      ],

      [INTENTS.LOCATION]: [
        /(فين|وين|العنوان|الموقع|المكان|location|address|where)/i,
        /(ازاي اوصل|ازاي اجي|الطريق)/i
      ],

      [INTENTS.HOURS]: [
        /(ساعات العمل|مواعيد|بتشتغلوا امتى|مفتوح|ساعات|hours|timing)/i,
        /(بتقفلوا امتى|بتفتحوا امتى)/i
      ],

      [INTENTS.CONTACT]: [
        /(رقم|تليفون|موبايل|اتصل|كلم|contact|phone|call)/i,
        /(ازاي اكلمكم|ازاي اتواصل)/i
      ],

      [INTENTS.COMPLAINT]: [
        /(شكوى|مشكلة|زعلان|مش راضي|غضبان|complaint|problem|issue)/i,
        /(مش عاجبني|مش كويس|وحش|سيء)/i,
        /(غلط|خطأ|فاشل)/i
      ],

      [INTENTS.THANKS]: [
        /(شكرا|شكراً|ميرسي|تسلم|ربنا يخليك|thanks|thank you)/i
      ],

      [INTENTS.GOODBYE]: [
        /(باي|سلام|مع السلامة|وداع|goodbye|bye)/i,
        /(هكلمك تاني|اتكلم معاك بعدين)/i
      ],

      [INTENTS.WORKSHOP_INQUIRY]: [
        /(ورشة|ورش|بوهيجيه|دكو|جملة|اسعار جملة)/i,
        /(عايز.*جملة|محتاج.*كميات)/i
      ],

      [INTENTS.PAINT_TYPES]: [
        /(متراليك|بيرل|سوليد|ميكا|انواع.*دهان)/i,
        /(نوع.*الدهان|انواع.*البويه)/i
      ]
    };
  }

  // Classify intent from message
  classify(messageText) {
    try {
      if (!messageText || typeof messageText !== 'string') {
        return {
          intent: INTENTS.UNCLEAR,
          confidence: 0.5,
          matches: []
        };
      }

      const text = messageText.trim();
      const scores = {};
      const matches = {};

      // Check each intent pattern
      Object.entries(this.patterns).forEach(([intent, patterns]) => {
        let matchCount = 0;
        const intentMatches = [];

        patterns.forEach(pattern => {
          if (pattern.test(text)) {
            matchCount++;
            intentMatches.push(pattern.toString());
          }
        });

        if (matchCount > 0) {
          scores[intent] = matchCount / patterns.length;
          matches[intent] = intentMatches;
        }
      });

      // Find highest scoring intent
      let bestIntent = INTENTS.UNCLEAR;
      let bestScore = 0.3; // Minimum threshold

      Object.entries(scores).forEach(([intent, score]) => {
        if (score > bestScore) {
          bestScore = score;
          bestIntent = intent;
        }
      });

      // Check for multiple intents
      const multipleIntents = Object.entries(scores)
        .filter(([intent, score]) => score >= 0.5)
        .map(([intent]) => intent);

      const result = {
        intent: bestIntent,
        confidence: bestScore,
        allIntents: scores,
        matches: matches[bestIntent] || [],
        isMultiIntent: multipleIntents.length > 1,
        multipleIntents
      };

      logger.info('Intent classified', {
        message: text.substring(0, 50),
        intent: bestIntent,
        confidence: bestScore
      });

      return result;
    } catch (error) {
      logger.logError(error, { context: 'IntentClassifier.classify', messageText });
      return {
        intent: INTENTS.UNCLEAR,
        confidence: 0.3,
        matches: []
      };
    }
  }

  // Classify with context
  classifyWithContext(messageText, conversationHistory = []) {
    const baseClassification = this.classify(messageText);

    // Adjust based on context
    if (conversationHistory.length > 0) {
      const lastIntent = conversationHistory[conversationHistory.length - 1]?.intent;

      // If last was pricing and current is unclear, likely still about pricing
      if (lastIntent === INTENTS.PRICING && baseClassification.intent === INTENTS.UNCLEAR) {
        if (this._isPricingFollowUp(messageText)) {
          baseClassification.intent = INTENTS.PRICING;
          baseClassification.confidence = 0.6;
          baseClassification.contextAdjusted = true;
        }
      }

      // If last was booking and current is unclear, might be providing details
      if (lastIntent === INTENTS.BOOKING && baseClassification.intent === INTENTS.UNCLEAR) {
        baseClassification.intent = INTENTS.BOOKING;
        baseClassification.confidence = 0.6;
        baseClassification.contextAdjusted = true;
      }
    }

    return baseClassification;
  }

  // Check if message is a pricing follow-up
  _isPricingFollowUp(text) {
    const followUpPatterns = [
      /تويوتا|هيونداي|شيفروليه|كيا|نيسان/i,
      /كامل|كاملة|كل العربية/i,
      /جنط|باب|صدام|كبوت/i
    ];

    return followUpPatterns.some(pattern => pattern.test(text));
  }

  // Get intent description
  getIntentDescription(intent) {
    const descriptions = {
      [INTENTS.GREETING]: 'تحية',
      [INTENTS.PRICING]: 'استفسار عن الأسعار',
      [INTENTS.SERVICES]: 'استفسار عن الخدمات',
      [INTENTS.BOOKING]: 'حجز موعد',
      [INTENTS.LOCATION]: 'السؤال عن الموقع',
      [INTENTS.HOURS]: 'السؤال عن مواعيد العمل',
      [INTENTS.CONTACT]: 'طلب معلومات الاتصال',
      [INTENTS.COMPLAINT]: 'شكوى',
      [INTENTS.THANKS]: 'شكر',
      [INTENTS.GOODBYE]: 'وداع',
      [INTENTS.WORKSHOP_INQUIRY]: 'استفسار ورش',
      [INTENTS.PAINT_TYPES]: 'السؤال عن أنواع الدهانات',
      [INTENTS.UNCLEAR]: 'غير واضح'
    };

    return descriptions[intent] || 'غير معروف';
  }

  // Get suggested response type based on intent
  getSuggestedResponseType(intent) {
    const responseTypes = {
      [INTENTS.GREETING]: 'greeting',
      [INTENTS.PRICING]: 'detailed_info',
      [INTENTS.SERVICES]: 'detailed_info',
      [INTENTS.BOOKING]: 'information_gathering',
      [INTENTS.LOCATION]: 'quick_info',
      [INTENTS.HOURS]: 'quick_info',
      [INTENTS.CONTACT]: 'quick_info',
      [INTENTS.COMPLAINT]: 'empathetic',
      [INTENTS.THANKS]: 'acknowledgment',
      [INTENTS.GOODBYE]: 'closing',
      [INTENTS.UNCLEAR]: 'clarification'
    };

    return responseTypes[intent] || 'general';
  }

  // Batch classify multiple messages
  classifyBatch(messages) {
    return messages.map(msg => this.classify(msg));
  }

  // Get confidence level description
  getConfidenceLevel(confidence) {
    if (confidence >= 0.8) return 'عالية';
    if (confidence >= 0.6) return 'متوسطة';
    if (confidence >= 0.4) return 'منخفضة';
    return 'منخفضة جداً';
  }

  // Test classifier
  test() {
    const testMessages = [
      'السلام عليكم',
      'عايز اعرف السعر',
      'بتقدموا ايه من خدمات؟',
      'محتاج احجز معاد',
      'فين الكابينة؟',
      'شكراً ليك',
      'باي'
    ];

    logger.info('Testing Intent Classifier');
    
    testMessages.forEach(msg => {
      const result = this.classify(msg);
      logger.info(`Message: "${msg}" -> Intent: ${result.intent} (${result.confidence.toFixed(2)})`);
    });

    return true;
  }
}

// Export singleton instance
module.exports = new IntentClassifier();
