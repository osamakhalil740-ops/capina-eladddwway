// ====================================
// ENTITY EXTRACTOR - Extract Entities from Text
// ====================================

const logger = require('../../services/logger.service');
const { ENTITIES, CAR_BRANDS, PAINT_TYPES } = require('../../config/constants');

class EntityExtractor {
  constructor() {
    // Define entity patterns
    this.patterns = {
      // Phone numbers (Egyptian format)
      [ENTITIES.PHONE_NUMBER]: [
        /\b(01[0-2,5]\d{8})\b/g,
        /\b(\+2\s*01[0-2,5]\s*\d{3}\s*\d{4})\b/g,
        /\b(01[0-2,5]\s*\d{3}\s*\d{5})\b/g
      ],

      // Prices (Egyptian pounds)
      [ENTITIES.PRICE]: [
        /(\d+)\s*(جنيه|جنية|ج\.م|pound)/gi,
        /بـ?\s*(\d+)/g,
        /سعر.*?(\d+)/gi
      ],

      // Car brands
      [ENTITIES.CAR_BRAND]: CAR_BRANDS.map(brand => new RegExp(brand, 'i')),

      // Paint types
      [ENTITIES.PAINT_TYPE]: Object.keys(PAINT_TYPES).map(type => new RegExp(type, 'i')),

      // Service types
      [ENTITIES.SERVICE_TYPE]: [
        /رش\s*(كامل|عربية|سيارة)/i,
        /تلميع/i,
        /سحق\s*خدوش/i,
        /رش\s*جنط/i,
        /دهان\s*بارتشن/i
      ],

      // Dates
      [ENTITIES.DATE]: [
        /(اليوم|بكرة|بكره|الصبح|المساء|النهاردة)/i,
        /(السبت|الأحد|الاتنين|الثلاثاء|الأربعاء|الخميس|الجمعة)/i,
        /\d{1,2}\/\d{1,2}/g
      ],

      // Times
      [ENTITIES.TIME]: [
        /\b(\d{1,2})\s*(الصبح|الضهر|العصر|المغرب|الليل)/i,
        /\b(\d{1,2}):(\d{2})/g,
        /(الفجر|الصبح|الضهر|العصر|المغرب|العشاء)/i
      ]
    };
  }

  // Extract all entities from text
  extract(text) {
    try {
      if (!text || typeof text !== 'string') {
        return {};
      }

      const entities = {};

      // Extract each entity type
      Object.entries(this.patterns).forEach(([entityType, patterns]) => {
        const extracted = this._extractEntity(text, patterns);
        if (extracted.length > 0) {
          entities[entityType] = extracted;
        }
      });

      // Post-process entities
      const processed = this._postProcess(entities);

      logger.info('Entities extracted', {
        text: text.substring(0, 50),
        entityCount: Object.keys(processed).length
      });

      return processed;
    } catch (error) {
      logger.logError(error, { context: 'EntityExtractor.extract', text });
      return {};
    }
  }

  // Extract specific entity type
  _extractEntity(text, patterns) {
    const matches = [];
    
    patterns.forEach(pattern => {
      const found = text.match(pattern);
      if (found) {
        matches.push(...found);
      }
    });

    // Remove duplicates and clean
    return [...new Set(matches)].map(m => m.trim());
  }

  // Post-process extracted entities
  _postProcess(entities) {
    const processed = {};

    Object.entries(entities).forEach(([type, values]) => {
      if (type === ENTITIES.PHONE_NUMBER) {
        processed[type] = this._cleanPhoneNumbers(values);
      } else if (type === ENTITIES.PRICE) {
        processed[type] = this._cleanPrices(values);
      } else if (type === ENTITIES.CAR_BRAND) {
        processed[type] = this._normalizeBrands(values);
      } else if (type === ENTITIES.PAINT_TYPE) {
        processed[type] = this._normalizePaintTypes(values);
      } else {
        processed[type] = values;
      }
    });

    return processed;
  }

  // Clean phone numbers
  _cleanPhoneNumbers(numbers) {
    return numbers.map(num => {
      // Remove spaces and special characters
      let cleaned = num.replace(/[\s\-()]/g, '');
      
      // Ensure it starts with 01
      if (cleaned.startsWith('+2')) {
        cleaned = '0' + cleaned.substring(2);
      }
      
      return cleaned;
    });
  }

  // Clean and parse prices
  _cleanPrices(prices) {
    return prices
      .map(price => {
        const match = price.match(/\d+/);
        return match ? parseInt(match[0]) : null;
      })
      .filter(p => p !== null);
  }

  // Normalize car brands
  _normalizeBrands(brands) {
    return brands.map(brand => {
      const normalized = brand.trim().toLowerCase();
      
      // Find matching brand in constants
      const match = CAR_BRANDS.find(b => 
        b.toLowerCase() === normalized
      );
      
      return match || brand;
    });
  }

  // Normalize paint types
  _normalizePaintTypes(types) {
    return types.map(type => {
      const normalized = type.trim();
      return Object.keys(PAINT_TYPES).find(t => 
        t.toLowerCase() === normalized.toLowerCase()
      ) || type;
    });
  }

  // Extract specific entity type
  extractType(text, entityType) {
    const patterns = this.patterns[entityType];
    if (!patterns) {
      return [];
    }

    return this._extractEntity(text, patterns);
  }

  // Check if text contains specific entity
  contains(text, entityType) {
    const extracted = this.extractType(text, entityType);
    return extracted.length > 0;
  }

  // Get entity with confidence score
  extractWithConfidence(text) {
    const entities = this.extract(text);
    const withConfidence = {};

    Object.entries(entities).forEach(([type, values]) => {
      withConfidence[type] = {
        values,
        confidence: this._calculateConfidence(type, values, text)
      };
    });

    return withConfidence;
  }

  // Calculate confidence for entity extraction
  _calculateConfidence(entityType, values, text) {
    if (values.length === 0) return 0;

    // Base confidence on pattern specificity
    const baseConfidence = {
      [ENTITIES.PHONE_NUMBER]: 0.95,
      [ENTITIES.PRICE]: 0.85,
      [ENTITIES.CAR_BRAND]: 0.90,
      [ENTITIES.PAINT_TYPE]: 0.90,
      [ENTITIES.SERVICE_TYPE]: 0.80,
      [ENTITIES.DATE]: 0.75,
      [ENTITIES.TIME]: 0.75
    };

    return baseConfidence[entityType] || 0.70;
  }

  // Extract car information
  extractCarInfo(text) {
    const brand = this.extractType(text, ENTITIES.CAR_BRAND);
    const serviceType = this.extractType(text, ENTITIES.SERVICE_TYPE);
    const paintType = this.extractType(text, ENTITIES.PAINT_TYPE);

    return {
      brand: brand[0] || null,
      serviceType: serviceType[0] || null,
      paintType: paintType[0] || null
    };
  }

  // Extract contact information
  extractContactInfo(text) {
    const phone = this.extractType(text, ENTITIES.PHONE_NUMBER);
    
    // Try to extract name (simple pattern)
    const namePattern = /(اسمي|انا|اسم)\s+(\w+)/i;
    const nameMatch = text.match(namePattern);
    
    return {
      phone: phone[0] || null,
      name: nameMatch ? nameMatch[2] : null
    };
  }

  // Extract booking information
  extractBookingInfo(text) {
    const date = this.extractType(text, ENTITIES.DATE);
    const time = this.extractType(text, ENTITIES.TIME);
    const carInfo = this.extractCarInfo(text);

    return {
      date: date[0] || null,
      time: time[0] || null,
      ...carInfo
    };
  }

  // Test extractor
  test() {
    const testTexts = [
      'عندي تويوتا كورولا عايز رش كامل',
      'رقمي 01012345678',
      'السعر كام؟ 4000 جنيه؟',
      'محتاج متراليك',
      'ممكن احجز بكرة الصبح؟'
    ];

    logger.info('Testing Entity Extractor');
    
    testTexts.forEach(text => {
      const entities = this.extract(text);
      logger.info(`Text: "${text}"`);
      logger.info('Entities:', entities);
    });

    return true;
  }
}

// Export singleton instance
module.exports = new EntityExtractor();
