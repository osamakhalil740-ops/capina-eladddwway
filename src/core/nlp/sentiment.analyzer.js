// ====================================
// SENTIMENT ANALYZER - Analyze Message Sentiment
// ====================================

const logger = require('../../services/logger.service');
const { SENTIMENT } = require('../../config/constants');

class SentimentAnalyzer {
  constructor() {
    // Define sentiment keywords (Arabic)
    this.positiveWords = [
      'شكرا', 'ممتاز', 'رائع', 'جميل', 'كويس', 'تمام', 'حلو', 'عظيم',
      'مبسوط', 'سعيد', 'فرحان', 'محترم', 'احترافي', 'ممكن', 'لطيف'
    ];

    this.negativeWords = [
      'سيء', 'وحش', 'غلط', 'مش كويس', 'زعلان', 'غضبان', 'مش راضي',
      'فاشل', 'مشكلة', 'خطأ', 'متأخر', 'بطيء', 'مش عاجبني'
    ];

    this.veryPositiveWords = [
      'ممتاز جدا', 'رائع جدا', 'احسن حاجة', 'مبدع', 'perfect', 'excellent'
    ];

    this.veryNegativeWords = [
      'فضيحة', 'كارثة', 'احتيال', 'نصب', 'سرقة', 'terrible', 'awful'
    ];
  }

  // Analyze sentiment
  analyze(text) {
    try {
      if (!text || typeof text !== 'string') {
        return {
          sentiment: SENTIMENT.NEUTRAL,
          score: 0,
          confidence: 0.5
        };
      }

      const lowerText = text.toLowerCase();
      let score = 0;

      // Check very positive
      this.veryPositiveWords.forEach(word => {
        if (lowerText.includes(word)) score += 2;
      });

      // Check positive
      this.positiveWords.forEach(word => {
        if (lowerText.includes(word)) score += 1;
      });

      // Check very negative
      this.veryNegativeWords.forEach(word => {
        if (lowerText.includes(word)) score -= 2;
      });

      // Check negative
      this.negativeWords.forEach(word => {
        if (lowerText.includes(word)) score -= 1;
      });

      // Determine sentiment
      let sentiment = SENTIMENT.NEUTRAL;
      if (score >= 2) sentiment = SENTIMENT.VERY_POSITIVE;
      else if (score >= 1) sentiment = SENTIMENT.POSITIVE;
      else if (score <= -2) sentiment = SENTIMENT.VERY_NEGATIVE;
      else if (score <= -1) sentiment = SENTIMENT.NEGATIVE;

      // Calculate confidence
      const confidence = Math.min(Math.abs(score) * 0.3 + 0.4, 1.0);

      logger.info('Sentiment analyzed', {
        text: text.substring(0, 50),
        sentiment,
        score,
        confidence
      });

      return {
        sentiment,
        score,
        confidence,
        isPositive: score > 0,
        isNegative: score < 0,
        isNeutral: score === 0
      };
    } catch (error) {
      logger.logError(error, { context: 'SentimentAnalyzer.analyze', text });
      return {
        sentiment: SENTIMENT.NEUTRAL,
        score: 0,
        confidence: 0.5
      };
    }
  }

  // Get sentiment description
  getDescription(sentiment) {
    const descriptions = {
      [SENTIMENT.VERY_POSITIVE]: 'إيجابي جداً',
      [SENTIMENT.POSITIVE]: 'إيجابي',
      [SENTIMENT.NEUTRAL]: 'محايد',
      [SENTIMENT.NEGATIVE]: 'سلبي',
      [SENTIMENT.VERY_NEGATIVE]: 'سلبي جداً'
    };

    return descriptions[sentiment] || 'غير معروف';
  }

  // Check if requires immediate attention
  requiresAttention(sentiment) {
    return sentiment === SENTIMENT.VERY_NEGATIVE || sentiment === SENTIMENT.NEGATIVE;
  }
}

module.exports = new SentimentAnalyzer();
