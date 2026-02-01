// ====================================
// STATE MACHINE - Conversation State Management
// ====================================

const logger = require('../../services/logger.service');
const sessionStore = require('./session.store');
const { STATES, INTENTS } = require('../../config/constants');

class StateMachine {
  // Initialize state for user
  static initialize(userId) {
    try {
      const state = {
        current: STATES.INITIAL,
        previous: null,
        history: [STATES.INITIAL],
        data: {},
        timestamp: Date.now()
      };

      sessionStore.update(userId, { state });
      logger.info(`State initialized for user: ${userId}`);
      
      return state;
    } catch (error) {
      logger.logError(error, { context: 'StateMachine.initialize', userId });
      return null;
    }
  }

  // Get current state
  static getState(userId) {
    try {
      const session = sessionStore.get(userId);
      
      if (!session || !session.state) {
        return this.initialize(userId);
      }

      return session.state;
    } catch (error) {
      logger.logError(error, { context: 'StateMachine.getState', userId });
      return null;
    }
  }

  // Transition to new state
  static transition(userId, newState, data = {}) {
    try {
      const currentState = this.getState(userId);
      
      // Validate transition
      if (!this.isValidTransition(currentState.current, newState)) {
        logger.warn(`Invalid state transition: ${currentState.current} -> ${newState}`, { userId });
        return false;
      }

      // Update state
      const updatedState = {
        current: newState,
        previous: currentState.current,
        history: [...currentState.history, newState],
        data: { ...currentState.data, ...data },
        timestamp: Date.now()
      };

      sessionStore.update(userId, { state: updatedState });
      
      logger.info(`State transition: ${currentState.current} -> ${newState}`, { userId });
      
      return updatedState;
    } catch (error) {
      logger.logError(error, { context: 'StateMachine.transition', userId });
      return null;
    }
  }

  // Determine next state based on intent
  static determineNextState(userId, intent, currentMessage) {
    try {
      const currentState = this.getState(userId);
      
      // State transition logic based on intent
      const stateMap = {
        [INTENTS.GREETING]: STATES.GREETING,
        [INTENTS.PRICING]: STATES.INQUIRY,
        [INTENTS.SERVICES]: STATES.INQUIRY,
        [INTENTS.BOOKING]: STATES.BOOKING,
        [INTENTS.COMPLAINT]: STATES.COMPLAINT_HANDLING,
        [INTENTS.LOCATION]: STATES.PROVIDING_INFO,
        [INTENTS.HOURS]: STATES.PROVIDING_INFO,
        [INTENTS.CONTACT]: STATES.PROVIDING_INFO,
        [INTENTS.UNCLEAR]: STATES.CLARIFICATION,
        [INTENTS.GOODBYE]: STATES.CLOSING,
        [INTENTS.THANKS]: STATES.CLOSING
      };

      const nextState = stateMap[intent] || this._inferNextState(currentState.current, intent);
      
      return nextState;
    } catch (error) {
      logger.logError(error, { context: 'StateMachine.determineNextState', userId });
      return STATES.INQUIRY;
    }
  }

  // Check if transition is valid
  static isValidTransition(fromState, toState) {
    // Define valid transitions
    const validTransitions = {
      [STATES.INITIAL]: [STATES.GREETING, STATES.INQUIRY],
      [STATES.GREETING]: [STATES.INQUIRY, STATES.PROVIDING_INFO],
      [STATES.INQUIRY]: [STATES.INFORMATION_GATHERING, STATES.PROVIDING_INFO, STATES.CLARIFICATION, STATES.BOOKING],
      [STATES.INFORMATION_GATHERING]: [STATES.PROVIDING_INFO, STATES.BOOKING, STATES.CLARIFICATION],
      [STATES.CLARIFICATION]: [STATES.INQUIRY, STATES.PROVIDING_INFO, STATES.BOOKING],
      [STATES.PROVIDING_INFO]: [STATES.INQUIRY, STATES.BOOKING, STATES.CLOSING],
      [STATES.BOOKING]: [STATES.INFORMATION_GATHERING, STATES.PROVIDING_INFO, STATES.CLOSING],
      [STATES.COMPLAINT_HANDLING]: [STATES.PROVIDING_INFO, STATES.CLOSING],
      [STATES.CLOSING]: [STATES.ENDED, STATES.GREETING],
      [STATES.ENDED]: [STATES.GREETING, STATES.INITIAL]
    };

    // Allow same-state transitions
    if (fromState === toState) return true;

    const allowed = validTransitions[fromState] || [];
    return allowed.includes(toState);
  }

  // Update state data
  static updateData(userId, data) {
    try {
      const state = this.getState(userId);
      
      const updatedState = {
        ...state,
        data: { ...state.data, ...data },
        timestamp: Date.now()
      };

      sessionStore.update(userId, { state: updatedState });
      
      return updatedState;
    } catch (error) {
      logger.logError(error, { context: 'StateMachine.updateData', userId });
      return null;
    }
  }

  // Get state data
  static getData(userId, key = null) {
    try {
      const state = this.getState(userId);
      
      if (key) {
        return state.data[key];
      }
      
      return state.data;
    } catch (error) {
      logger.logError(error, { context: 'StateMachine.getData', userId });
      return null;
    }
  }

  // Reset state
  static reset(userId) {
    try {
      return this.initialize(userId);
    } catch (error) {
      logger.logError(error, { context: 'StateMachine.reset', userId });
      return null;
    }
  }

  // Get state history
  static getHistory(userId) {
    try {
      const state = this.getState(userId);
      return state.history;
    } catch (error) {
      logger.logError(error, { context: 'StateMachine.getHistory', userId });
      return [];
    }
  }

  // Check if in specific state
  static isInState(userId, stateName) {
    const state = this.getState(userId);
    return state.current === stateName;
  }

  // Private: Infer next state based on current state
  static _inferNextState(currentState, intent) {
    // If already in inquiry/providing info, stay there unless specific intent
    if (currentState === STATES.INQUIRY || currentState === STATES.PROVIDING_INFO) {
      return currentState;
    }

    // Default to inquiry for most intents
    return STATES.INQUIRY;
  }

  // Get state duration
  static getStateDuration(userId) {
    try {
      const state = this.getState(userId);
      return Date.now() - state.timestamp;
    } catch (error) {
      logger.logError(error, { context: 'StateMachine.getStateDuration', userId });
      return 0;
    }
  }

  // Check if conversation should end
  static shouldEndConversation(userId) {
    try {
      const state = this.getState(userId);
      
      // End if in closing state for too long
      if (state.current === STATES.CLOSING) {
        const duration = this.getStateDuration(userId);
        return duration > 60000; // 1 minute
      }

      // End if ended state
      return state.current === STATES.ENDED;
    } catch (error) {
      logger.logError(error, { context: 'StateMachine.shouldEndConversation', userId });
      return false;
    }
  }
}

module.exports = StateMachine;
