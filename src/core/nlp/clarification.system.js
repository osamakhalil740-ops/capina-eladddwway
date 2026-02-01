// ====================================
// CLARIFICATION SYSTEM - Handle Unclear Messages
// ====================================

const logger = require('../../services/logger.service');
const { INTENTS } = require('../../config/constants');

class ClarificationSystem {
  // Generate clarification question
  generateClarification(intent, messageText, entities = {}) {
    try {
      const clarifications = {
        [INTENTS.PRICING]: this._pricingClarification(messageText, entities),
        [INTENTS.SERVICES]: this._servicesClarification(messageText, entities),
        [INTENTS.BOOKING]: this._bookingClarification(messageText, entities),
        [INTENTS.UNCLEAR]: this._generalClarification(messageText)
      };

      const clarification = clarifications[intent] || this._generalClarification(messageText);

      logger.info('Clarification generated', { intent, clarification });

      return clarification;
    } catch (error) {
      logger.logError(error, { context: 'ClarificationSystem.generateClarification' });
      return 'ممكن توضح أكتر؟ 🤔';
    }
  }

  // Pricing clarification
  _pricingClarification(text, entities) {
    if (!entities.car_brand) {
      return 'تمام! عايز تعرف السعر لنوع عربية إيه؟ (تويوتا، هيونداي، ...)';
    }

    if (!entities.service_type) {
      return 'رش كامل ولا خدمة معينة؟ (رش جنط، تلميع، سحق خدوش)';
    }

    return 'ممكن تحدد أكتر إيه اللي محتاج سعره؟';
  }

  // Services clarification
  _servicesClarification(text, entities) {
    return 'عايز تعرف عن خدمة معينة؟\n1️⃣ رش كامل\n2️⃣ تلميع\n3️⃣ رش جنوط\n4️⃣ أنواع الدهانات';
  }

  // Booking clarification
  _bookingClarification(text, entities) {
    const missing = [];

    if (!entities.car_brand) missing.push('نوع العربية');
    if (!entities.service_type) missing.push('نوع الخدمة');
    if (!entities.phone_number) missing.push('رقم التليفون');

    if (missing.length > 0) {
      return `عشان نحجزلك، محتاجين: ${missing.join(' و ')} 📝`;
    }

    return 'تمام! عايز تحجز امتى؟';
  }

  // General clarification
  _generalClarification(text) {
    const clarifications = [
      'ممكن توضح أكتر؟ مش متأكد فهمت قصدك 🤔',
      'عذراً، ممكن تشرح بطريقة تانية؟',
      'مش واضح قصدك، ممكن تقول إيه اللي محتاجه بالظبط؟'
    ];

    return clarifications[Math.floor(Math.random() * clarifications.length)];
  }

  // Check if message needs clarification
  needsClarification(confidence, intent) {
    return confidence < 0.6 || intent === INTENTS.UNCLEAR;
  }
}

module.exports = new ClarificationSystem();
