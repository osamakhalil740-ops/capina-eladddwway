// معالجات الرسائل والذكاء الاصطناعي للشات بوت
const {
  WELCOME_MESSAGE,
  MAIN_QUICK_REPLIES,
  RESPONSES,
  SMART_REPLIES,
  PRICING_INFO,
  FOLLOW_UP
} = require('./responses');

const axios = require('axios');

// إرسال رسالة عادية
async function sendMessage(recipientId, messageText, quickReplies = null) {
  const messageData = {
    recipient: { id: recipientId },
    message: {
      text: messageText
    }
  };

  // إضافة الأزرار السريعة إذا كانت موجودة
  if (quickReplies) {
    messageData.message.quick_replies = quickReplies;
  }

  try {
    await axios.post(
      `https://graph.facebook.com/v18.0/me/messages?access_token=${process.env.PAGE_ACCESS_TOKEN}`,
      messageData
    );
  } catch (error) {
    console.error('خطأ في إرسال الرسالة:', error.response?.data || error.message);
  }
}

// إرسال رسالة الترحيب مع الأزرار
async function sendWelcomeMessage(recipientId) {
  await sendMessage(recipientId, WELCOME_MESSAGE, MAIN_QUICK_REPLIES);
}

// التحقق من الردود الذكية
function checkSmartReply(messageText) {
  for (const [key, value] of Object.entries(SMART_REPLIES)) {
    for (const pattern of value.patterns) {
      if (pattern.test(messageText)) {
        return value.response;
      }
    }
  }
  return null;
}

// معالجة الرسالة النصية
async function handleMessage(senderId, messageText) {
  // التحقق من الردود الذكية أولاً
  const smartReply = checkSmartReply(messageText);
  
  if (smartReply) {
    // إذا كانت تحية، أرسل الترحيب مع الأزرار
    if (SMART_REPLIES.greetings.patterns.some(p => p.test(messageText))) {
      await sendWelcomeMessage(senderId);
    } else {
      await sendMessage(senderId, smartReply, MAIN_QUICK_REPLIES);
    }
  } else {
    // رد افتراضي للرسائل غير المعروفة
    await sendMessage(senderId, RESPONSES.DEFAULT, MAIN_QUICK_REPLIES);
  }
}

// معالجة الضغط على الأزرار السريعة
async function handlePostback(senderId, payload) {
  let response = RESPONSES[payload] || RESPONSES.DEFAULT;
  
  // إرسال الرد مع الأزرار السريعة
  await sendMessage(senderId, response, MAIN_QUICK_REPLIES);
}

// معالجة Quick Reply (الأزرار السريعة)
async function handleQuickReply(senderId, payload) {
  await handlePostback(senderId, payload);
}

module.exports = {
  sendMessage,
  sendWelcomeMessage,
  handleMessage,
  handlePostback,
  handleQuickReply
};
