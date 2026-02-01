// ====================================
// RAG ENGINE - Retrieval Augmented Generation
// ====================================

const fs = require('fs');
const path = require('path');
const logger = require('../../services/logger.service');

class RAGEngine {
  constructor() {
    this.knowledgeBase = null;
    this.loadKnowledgeBase();
  }

  // Load knowledge base
  loadKnowledgeBase() {
    try {
      const kbPath = path.join(__dirname, 'knowledge.base.json');
      const data = fs.readFileSync(kbPath, 'utf8');
      this.knowledgeBase = JSON.parse(data);
      logger.info('Knowledge base loaded successfully');
    } catch (error) {
      logger.logError(error, { context: 'RAGEngine.loadKnowledgeBase' });
      this.knowledgeBase = {};
    }
  }

  // Retrieve relevant information
  retrieve(query, intent) {
    try {
      const lowerQuery = query.toLowerCase();
      const results = [];

      // Based on intent, retrieve relevant knowledge
      if (intent === 'pricing') {
        results.push(...this._retrievePricing(lowerQuery));
      } else if (intent === 'services') {
        results.push(...this._retrieveServices(lowerQuery));
      } else if (intent === 'contact' || intent === 'hours' || intent === 'location') {
        results.push(this.knowledgeBase.business_info);
      } else if (intent === 'paint_types') {
        results.push(...this._retrievePaintTypes(lowerQuery));
      } else if (intent === 'workshop_inquiry') {
        results.push(this.knowledgeBase.workshop_offers);
      }

      // Search FAQ
      const faqResults = this._searchFAQ(lowerQuery);
      results.push(...faqResults);

      logger.info('RAG retrieval', { intent, resultCount: results.length });

      return results;
    } catch (error) {
      logger.logError(error, { context: 'RAGEngine.retrieve' });
      return [];
    }
  }

  // Retrieve pricing information
  _retrievePricing(query) {
    const results = [];
    
    Object.values(this.knowledgeBase.pricing).forEach(item => {
      if (this._matchesQuery(query, item.name) || 
          this._matchesQuery(query, item.description)) {
        results.push(item);
      }
    });

    return results;
  }

  // Retrieve services
  _retrieveServices(query) {
    return [this.knowledgeBase.business_info];
  }

  // Retrieve paint types
  _retrievePaintTypes(query) {
    const results = [];
    
    Object.values(this.knowledgeBase.paint_types).forEach(item => {
      if (this._matchesQuery(query, item.name) || 
          this._matchesQuery(query, item.description)) {
        results.push(item);
      }
    });

    return results;
  }

  // Search FAQ
  _searchFAQ(query) {
    const results = [];
    
    this.knowledgeBase.faq.forEach(item => {
      if (this._matchesQuery(query, item.question) || 
          this._matchesQuery(query, item.answer)) {
        results.push(item);
      }
    });

    return results.slice(0, 3); // Top 3 results
  }

  // Check if query matches text
  _matchesQuery(query, text) {
    if (!text) return false;
    const lowerText = text.toLowerCase();
    return query.split(' ').some(word => 
      word.length > 2 && lowerText.includes(word)
    );
  }

  // Get business info
  getBusinessInfo() {
    return this.knowledgeBase.business_info;
  }

  // Get pricing by service
  getPricing(serviceName) {
    return Object.values(this.knowledgeBase.pricing).find(item =>
      item.name.includes(serviceName)
    );
  }

  // Get all pricing
  getAllPricing() {
    return this.knowledgeBase.pricing;
  }

  // Get paint types
  getPaintTypes() {
    return this.knowledgeBase.paint_types;
  }

  // Get response template
  getTemplate(templateName) {
    const template = this.knowledgeBase.response_templates[templateName];
    if (template) {
      return template.replace('{phone}', this.knowledgeBase.business_info.phone);
    }
    return null;
  }
}

module.exports = new RAGEngine();
