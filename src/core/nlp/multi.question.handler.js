// ====================================
// MULTI-QUESTION HANDLER - Handle Multiple Questions
// ====================================

const logger = require('../../services/logger.service');
const intentClassifier = require('./intent.classifier');

class MultiQuestionHandler {
  // Detect if message contains multiple questions
  detectMultipleQuestions(text) {
    try {
      // Question markers
      const questionMarkers = ['؟', '?', 'و', 'وكمان', 'وبرضو', 'and', 'also'];
      
      // Split by markers
      const segments = this._splitByMarkers(text, questionMarkers);
      
      if (segments.length <= 1) {
        return {
          isMultiple: false,
          questions: [text],
          count: 1
        };
      }

      // Classify each segment
      const questions = segments.map(segment => {
        const classification = intentClassifier.classify(segment);
        return {
          text: segment.trim(),
          intent: classification.intent,
          confidence: classification.confidence
        };
      });

      // Filter out non-questions
      const validQuestions = questions.filter(q => q.intent !== 'unclear');

      logger.info('Multiple questions detected', {
        count: validQuestions.length,
        intents: validQuestions.map(q => q.intent)
      });

      return {
        isMultiple: validQuestions.length > 1,
        questions: validQuestions,
        count: validQuestions.length
      };
    } catch (error) {
      logger.logError(error, { context: 'MultiQuestionHandler.detectMultipleQuestions' });
      return {
        isMultiple: false,
        questions: [{ text, intent: 'unclear', confidence: 0.5 }],
        count: 1
      };
    }
  }

  // Split text by markers
  _splitByMarkers(text, markers) {
    let segments = [text];

    markers.forEach(marker => {
      const newSegments = [];
      segments.forEach(segment => {
        const parts = segment.split(marker);
        newSegments.push(...parts.filter(p => p.trim().length > 0));
      });
      segments = newSegments;
    });

    return segments;
  }

  // Generate combined response
  generateCombinedResponse(questions, responses) {
    try {
      if (questions.length === 1) {
        return responses[0];
      }

      // Combine responses with numbering
      let combined = 'تمام! بالنسبة لأسئلتك:\n\n';
      
      questions.forEach((q, index) => {
        const emoji = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣'][index] || `${index + 1}.`;
        combined += `${emoji} ${responses[index]}\n\n`;
      });

      combined += 'في حاجة تانية أقدر أساعدك فيها؟ 👍';

      return combined;
    } catch (error) {
      logger.logError(error, { context: 'MultiQuestionHandler.generateCombinedResponse' });
      return responses[0] || 'عذراً، ممكن تحاول تاني؟';
    }
  }
}

module.exports = new MultiQuestionHandler();
