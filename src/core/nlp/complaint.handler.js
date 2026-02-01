// ====================================
// COMPLAINT HANDLER - Handle Customer Complaints
// ====================================

const logger = require('../../services/logger.service');
const { PHONE_NUMBER } = require('../../config/constants');

class ComplaintHandler {
  // Analyze complaint severity
  analyzeSeverity(text, sentiment) {
    try {
      const urgentKeywords = ['فوراً', 'حالاً', 'دلوقتي', 'urgent', 'immediately'];
      const legalKeywords = ['محامي', 'شرطة', 'قانون', 'حقوقي', 'lawyer'];
      const angerKeywords = ['غضبان', 'زعلان جدا', 'مش هسكت', 'هفضحكم'];

      const lowerText = text.toLowerCase();
      
      let severity = 'low';
      
      if (sentiment.sentiment === 'very_negative') {
        severity = 'high';
      } else if (sentiment.sentiment === 'negative') {
        severity = 'medium';
      }

      // Check for urgent keywords
      if (urgentKeywords.some(k => lowerText.includes(k))) {
        severity = 'high';
      }

      // Check for legal/escalation keywords
      if (legalKeywords.some(k => lowerText.includes(k)) || 
          angerKeywords.some(k => lowerText.includes(k))) {
        severity = 'critical';
      }

      logger.info('Complaint severity analyzed', { severity, text: text.substring(0, 50) });

      return {
        severity,
        requiresEscalation: severity === 'critical' || severity === 'high',
        requiresImmediate: severity === 'critical'
      };
    } catch (error) {
      logger.logError(error, { context: 'ComplaintHandler.analyzeSeverity' });
      return { severity: 'medium', requiresEscalation: true };
    }
  }

  // Generate appropriate response
  generateResponse(severity, text) {
    const responses = {
      low: `آسفين على المشكلة دي 🙏 حد من الفريق هيتواصل معاك قريب لحل الموضوع. تقدر تكلمنا على ${PHONE_NUMBER} لو محتاج رد أسرع.`,
      
      medium: `آسفين جداً على اللي حصل 🙏 المشكلة دي مش مقبولة خالص. ممكن تكلم المدير مباشرة على ${PHONE_NUMBER} عشان نحلها فوراً؟ أو سيب رقمك وهنكلمك في خلال دقائق.`,
      
      high: `أنا آسف جداً على اللي حصل معاك 🙏 المشكلة دي أولوية قصوى عندنا. رجاءً اتصل بالمدير حالاً على ${PHONE_NUMBER} أو سيب رقمك وهيكلمك في أقل من 5 دقايق. هنحل الموضوع فوراً.`,
      
      critical: `أعتذر بشدة عن اللي حصل 🙏 المشكلة دي خطيرة وهناخد إجراء فوري. المدير العام هيكلمك شخصياً دلوقتي. رجاءً اتصل على ${PHONE_NUMBER} أو سيب رقمك عشان نتواصل معاك فوراً. احنا ملتزمين بحل الموضوع بالكامل.`
    };

    return responses[severity] || responses.medium;
  }

  // Extract complaint details
  extractDetails(text) {
    const details = {
      text,
      type: null,
      subject: null
    };

    // Identify complaint type
    if (text.includes('دهان') || text.includes('بوية')) {
      details.type = 'paint_quality';
      details.subject = 'جودة الدهان';
    } else if (text.includes('وقت') || text.includes('تأخير') || text.includes('متأخر')) {
      details.type = 'timing';
      details.subject = 'التأخير في العمل';
    } else if (text.includes('سعر') || text.includes('فلوس') || text.includes('حساب')) {
      details.type = 'pricing';
      details.subject = 'السعر والفواتير';
    } else if (text.includes('خدمة') || text.includes('معاملة')) {
      details.type = 'service';
      details.subject = 'جودة الخدمة';
    }

    return details;
  }

  // Log complaint for tracking
  logComplaint(userId, severity, details) {
    logger.error('COMPLAINT RECEIVED', {
      userId,
      severity,
      type: details.type,
      subject: details.subject,
      text: details.text.substring(0, 100),
      timestamp: new Date().toISOString()
    });
  }
}

module.exports = new ComplaintHandler();
