# Rajan Social: Email और Phone OTP सेटअप

यह गाइड उस प्रोजेक्ट एडमिन/अभिभावक के लिए है जो Supabase Auth सेटिंग संभालता है। SMTP पासवर्ड, API key, फोन-provider secret या Expo token कभी GitHub, ऐप कोड या ChatGPT चैट में न डालें। इन्हें केवल संबंधित provider के सुरक्षित dashboard में भरें।

## 1. Email OTP

1. Supabase Dashboard में सही Rajan Social project खोलें।
2. **Authentication → Providers → Email** में Email provider चालू रखें। Email confirmation/OTP verification बंद न करें।
3. **Authentication → SMTP Settings** में custom SMTP चालू करें।
4. अपने transactional email provider से मिले SMTP host, port, username और SMTP password भरें। साथ में verified sender email और sender name `Rajan Social` रखें। SMTP password की जगह सामान्य API key न डालें।
5. Sender domain पर provider द्वारा दिए गए SPF और DKIM records लगाएँ; उपलब्ध हो तो DMARC भी सेट करें।
6. **Authentication → Email Templates** में OTP template में `{{ .Token }}` दिखना चाहिए। Magic-link-only template से OTP स्क्रीन पर कोड नहीं मिलेगा।
7. **Authentication → Rate Limits** में सुरक्षित limits रखें; शुरुआती setup में बार-बार OTP भेजकर limit न बढ़ाएँ।
8. एक अधिकृत test mailbox से signup और login दोनों जाँचें। Inbox के साथ Spam/Junk भी देखें।

### मौजूदा जाँच में मिला मुद्दा

पहले SMTP test में `535 Authentication failed` मिला था। इसलिए SMTP username/password, चुना हुआ SMTP port और provider account की SMTP अनुमति दोबारा जाँचें। सही credentials सेव होने के बाद ही असली email delivery को verified मानें।

## 2. Phone OTP / WhatsApp OTP

अभी Supabase Auth में phone provider disabled होने की त्रुटि मिली थी। इसलिए ऐप का SMS/WhatsApp बटन अकेले OTP नहीं भेज सकता। अधिकृत वयस्क एडमिन को **Authentication → Providers → Phone** में provider चालू करके उसके credentials सुरक्षित रूप से सेट करने होंगे। भारत में bulk/transactional SMS के लिए लागू sender और DLT नियम भी पूरे करने होंगे। WhatsApp delivery के लिए provider पर WhatsApp channel अलग से सक्षम होना चाहिए।

सेटअप के बाद एक test number से OTP भेजना और verify करना दोनों जाँचें। Provider चालू न हो तो ऐप में Phone OTP को चालू/काम करता हुआ न बताएं।

## 3. सुरक्षा और रिलीज़ चेक

- Email/phone verification को bypass न करें और auto-confirm चालू करके production login का विकल्प न बनाएं।
- Service-role key, SMTP password, SMS provider secret या WhatsApp secret केवल server/provider dashboard में रखें; mobile app में केवल Supabase publishable key रहती है।
- OTP expiry और rate limits की जाँच करें।
- Production से पहले नए test account, existing account login, गलत OTP, expired OTP और resend cooldown जाँचें।
- सफल configuration के बाद ही वास्तविक delivery को पास मानें; TypeScript या Expo export सफल होना email/SMS delivery का प्रमाण नहीं है।

## आधिकारिक दस्तावेज़

- [Supabase custom SMTP guide](https://supabase.com/docs/guides/auth/auth-smtp)
- [Supabase Auth rate limits](https://supabase.com/docs/guides/auth/rate-limits)
- [Supabase production checklist](https://supabase.com/docs/guides/deployment/going-into-prod)
