# 🎨 شات بوت كابينة العدوي 🚗

شات بوت ذكي لماسنجر فيسبوك - مصمم خصيصاً لكابينة العدوي لدهانات السيارات
بيتكلم مصري بسيط وودود، ويقدم خدمة عملاء سريعة وفعالة!

---

## 🌟 **المميزات**

✅ **لغة مصرية بسيطة** - يتكلم زي الصاحب، مش آلي  
✅ **ردود سريعة** - يرد في 3-5 ثواني  
✅ **أزرار تفاعلية** - أسعار، عروض، حجز، اتصال  
✅ **ذكي في الردود** - يفهم أسئلة زي "السعر كام؟" و "فين الموقع؟"  
✅ **تحويل لخدمة العملاء** - أي سؤال معقد يحوله للفريق  
✅ **متابعة تلقائية** - يسأل "لسه معاك؟" لو العميل سكت  

---

## 📋 **المتطلبات**

قبل ما تبدأ، تأكد إن عندك:

- ✅ **Node.js** (نسخة 14 أو أحدث)
- ✅ **حساب Facebook Developer**
- ✅ **Facebook Page** للكابينة
- ✅ **نت مستقر** للتطوير

---

## 🚀 **خطوات التثبيت**

### **1. نزل المشروع**
```bash
git clone <repository-url>
cd kabina-eladawy-chatbot
```

### **2. ثبت الحزم**
```bash
npm install
```

### **3. اعمل ملف `.env`**
انسخ ملف `.env.example` واملى البيانات:
```bash
cp .env.example .env
```

افتح ملف `.env` وحط التوكنات بتاعتك:
```env
PAGE_ACCESS_TOKEN=your_facebook_page_access_token
VERIFY_TOKEN=your_custom_verify_token_12345
PORT=3000
PHONE_NUMBER=01144003490
BUSINESS_NAME=كابينة العدوي
```

### **4. شغل السيرفر**
```bash
npm start
```

أو للتطوير مع auto-reload:
```bash
npm run dev
```

---

## 🔧 **إعداد Facebook Messenger**

### **الخطوة 1: إنشاء Facebook App**

1. روح على [Facebook Developers](https://developers.facebook.com/)
2. اضغط **"Create App"**
3. اختر **"Business"** كنوع التطبيق
4. املى اسم التطبيق: `Kabina Eladawy Chatbot`

### **الخطوة 2: إضافة Messenger**

1. من لوحة التحكم، اضغط **"Add Product"**
2. اختر **"Messenger"** واضغط **"Set Up"**
3. في قسم **"Access Tokens"**:
   - اختر صفحة الفيسبوك بتاعتك
   - اضغط **"Generate Token"**
   - انسخ الـ Token وحطه في ملف `.env` في `PAGE_ACCESS_TOKEN`

### **الخطوة 3: إعداد Webhook**

⚠️ **مهم**: لازم السيرفر بتاعك يكون متاح على الإنترنت (HTTPS)

#### **للتجربة المحلية - استخدم ngrok:**
```bash
# نزل ngrok من https://ngrok.com/
ngrok http 3000
```

سينتج رابط زي: `https://abc123.ngrok.io`

#### **إعداد الـ Webhook في فيسبوك:**

1. في لوحة Messenger، روح لـ **"Webhooks"**
2. اضغط **"Add Callback URL"**
3. املى البيانات:
   - **Callback URL**: `https://your-domain.com/webhook` (أو رابط ngrok)
   - **Verify Token**: نفس اللي حطيته في `.env`
4. اختار الـ Subscription Fields:
   - ✅ `messages`
   - ✅ `messaging_postbacks`
   - ✅ `messaging_optins`
5. اضغط **"Verify and Save"**

### **الخطوة 4: ربط الصفحة بالـ Webhook**

1. في قسم **"Webhooks"**
2. اضغط **"Add Subscriptions"**
3. اختر صفحة الفيسبوك
4. اضغط **"Subscribe"**

### **الخطوة 5: إعداد Get Started Button**

استخدم Graph API لإضافة زر "ابدأ" في الماسنجر:

```bash
curl -X POST "https://graph.facebook.com/v18.0/me/messenger_profile?access_token=YOUR_PAGE_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "get_started": {"payload": "GET_STARTED"}
  }'
```

### **الخطوة 6: إعداد القائمة الثابتة (اختياري)**

```bash
curl -X POST "https://graph.facebook.com/v18.0/me/messenger_profile?access_token=YOUR_PAGE_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "persistent_menu": [
      {
        "locale": "default",
        "composer_input_disabled": false,
        "call_to_actions": [
          {
            "type": "postback",
            "title": "🎨 أسعار دهانات",
            "payload": "PRICES"
          },
          {
            "type": "postback",
            "title": "🔥 رش عربية كاملة",
            "payload": "FULL_PAINT"
          },
          {
            "type": "postback",
            "title": "📞 اتصل بنا",
            "payload": "CONTACT"
          }
        ]
      }
    ]
  }'
```

---

## 🌐 **النشر على سيرفر حقيقي**

### **الخيار 1: Heroku (مجاني)**

1. نزل [Heroku CLI](https://devcenter.heroku.com/articles/heroku-cli)
2. سجل دخول:
   ```bash
   heroku login
   ```
3. أنشئ تطبيق جديد:
   ```bash
   heroku create kabina-chatbot
   ```
4. اضبط المتغيرات:
   ```bash
   heroku config:set PAGE_ACCESS_TOKEN=your_token
   heroku config:set VERIFY_TOKEN=your_verify_token
   heroku config:set PHONE_NUMBER=01144003490
   ```
5. ارفع الكود:
   ```bash
   git push heroku main
   ```

### **الخيار 2: Render.com (مجاني)**

1. روح على [Render.com](https://render.com/)
2. اضغط **"New +"** → **"Web Service"**
3. اربط الـ GitHub repo
4. املى:
   - **Name**: `kabina-chatbot`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
5. اضف Environment Variables من لوحة التحكم

### **الخيار 3: VPS خاص**

```bash
# على السيرفر
git clone <your-repo>
cd kabina-eladawy-chatbot
npm install
npm install -g pm2

# شغل الـ bot
pm2 start server.js --name "kabina-chatbot"
pm2 startup
pm2 save
```

---

## 📱 **الاختبار**

1. افتح صفحة الفيسبوك من الماسنجر
2. ابعت "هلو" أو اضغط **"ابدأ"**
3. المفروض البوت يرد بالترحيب والأزرار
4. جرب الأزرار والردود

### **اختبارات مهمة:**
- ✅ التحية: "هلو" → يرد بترحيب
- ✅ السعر: "السعر كام؟" → يسأل عن نوع العربية
- ✅ الأزرار السريعة: تشتغل كلها
- ✅ رقم التليفون: يعرض `01144003490`

---

## 📂 **هيكل المشروع**

```
kabina-eladawy-chatbot/
│
├── server.js           # السيرفر الرئيسي وWebhook
├── handlers.js         # معالجة الرسائل والردود
├── responses.js        # جميع الردود المصرية
├── package.json        # معلومات المشروع والحزم
├── .env.example        # مثال لملف البيئة
├── .gitignore         # ملفات مستثناة من Git
└── README.md          # التوثيق (هذا الملف)
```

---

## 🎯 **تخصيص الردود**

كل الردود موجودة في ملف `responses.js`. تقدر تعدلها بسهولة:

### **مثال: تغيير رسالة الترحيب**
```javascript
const WELCOME_MESSAGE = `أهلاً بيك 👋
نورت كابينة العدوي الجديدة! 🎉`;
```

### **مثال: إضافة رد ذكي جديد**
```javascript
// في SMART_REPLIES
booking: {
  patterns: [/عايز احجز/i, /حجز/i],
  response: 'تمام! ابعت نوع العربية واليوم اللي يناسبك 📅'
}
```

---

## 🔥 **الردود المتاحة**

### **الأزرار الرئيسية:**
1. **أسعار دهانات** → يوجه للسؤال عن نوع العربية
2. **عرض ورش التجهيز** → عرض خاص للورش
3. **رش عربية كاملة** → عرض 4000 جنيه
4. **أكلم حد** → رقم التليفون والتحويل

### **الردود الذكية التلقائية:**
- التحيات: "هلو"، "السلام عليكم"
- السعر: "السعر كام؟"، "بكام؟"
- الموقع: "فين؟"، "العنوان"
- ساعات العمل: "بتشتغلوا امتى؟"
- الشكر: "شكراً"، "ميرسي"

---

## ⚠️ **استكشاف الأخطاء**

### **المشكلة: البوت مش بيرد**
- ✅ تأكد إن السيرفر شغال: `npm start`
- ✅ تأكد إن الـ Webhook متحقق منه في فيسبوك
- ✅ شوف الـ logs في الكونسول
- ✅ تأكد إن الـ `PAGE_ACCESS_TOKEN` صحيح

### **المشكلة: Webhook Verification Failed**
- ✅ تأكد إن `VERIFY_TOKEN` في `.env` نفسه اللي في فيسبوك
- ✅ تأكد إن السيرفر متاح على HTTPS

### **المشكلة: الأزرار مش ظاهرة**
- ✅ امسح محادثة البوت وابدأ جديد
- ✅ تأكد من تنفيذ Get Started button setup

---

## 📞 **التواصل والدعم**

- **رقم الكابينة**: 01144003490
- **الصفحة**: [كابينة العدوي على فيسبوك]

---

## 📝 **ملاحظات مهمة**

1. **الخصوصية**: البوت مش بيحفظ بيانات العملاء
2. **الأمان**: خلي `.env` في `.gitignore` دايماً
3. **التحديثات**: لو عدلت حاجة، restart السيرفر
4. **الاختبار**: اختبر كل تعديل قبل النشر

---

## 🎉 **جاهز للانطلاق!**

لو اتبعت الخطوات دي، البوت هيكون شغال 100% على صفحتك 🚀

**عايز مساعدة؟** راجع التوثيق أو اتصل بالدعم الفني.

---

**صنع بحب لكابينة العدوي 🎨🚗**
