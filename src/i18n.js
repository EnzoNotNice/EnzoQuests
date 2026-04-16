'use strict';

const translations = {
  ar: {
    quest_header: '## - {name}',
    meta_title: '- **العنوان:** {title}',
    meta_publisher: '- **الناشر:** {publisher}',
    meta_program: '- **البرنامج:** {program}',
    meta_expires: '- **ينتهي في:** {expiry}',
    expiry_none: 'لا يوجد تاريخ انتهاء',
    
    conditions_header: '## - الشروط',
    region: '- **المنطقة:** {region}',
    age_requirement: '- **متطلبات العمر:** {age}',
    worldwide: 'جميع أنحاء العالم',
    all_ages: 'جميع الأعمار',
    
    tasks_header: '## - المهام',
    rewards_header: '## - الجوائز',
    reward_type: '- **النوع:** {type}',
    reward_name: '- **الاسم:** {name}',
    reward_quantity: '- **الكمية:** {quantity}',
    reward_code: '- **الكود:** `{code}`',
    
    view_quest: 'عرض المهمة',
    new_quest_ping: '- {target} تم اكتشاف مهمة جديدة!',
    
    status_title: '- حالة بوت EnzoQuests',
    status_health: '- **الحالة:** يعمل بشكل جيد',
    status_uptime: '- **مدة العمل:** {uptime}',
    status_total_quests: '- **مجموع الكويستات:** {count}',
    status_last_poll: '- **آخر فحص:** {lastPoll}',
    status_active_tokens: '- **الحسابات النشطة:** {count}',
    
    check_started: '- بدأ فحص الكويستات الآن...',
    check_finished: '- انتهى الفحص. تم العثور على {count} كويست جديد.',
    
    last_quests_title: '- آخر الكويستات المكتشفة',
    no_quests_found: '- لا يوجد كويستات مسجلة حالياً.',

    fetching_quest: 'جاري جلب بيانات الكويست',
    quest_not_found: 'لم يتم العثور على الكويست',
    notification_sent: 'تم إرسال إشعار التجربة بنجاح!',
    
    webhook_added: '- تمت إضافة الـ Webhook بنجاح: **{name}**',
    webhook_removed: '- تم حذف الـ Webhook بنجاح.',
    webhook_list_title: '- الـ Webhooks المسجلة حالياً',
    webhook_empty: '- لا توجد Webhooks مسجلة حالياً.',
    
    settings_updated: '- تم تحديث الإعدادات بنجاح: **{key}** -> `{value}`',
    ping_target_label: 'المنشن المخصص',
    
    token_alert_title: '- تنبيه أمني خطر',
    token_alert_body: 'أحد حساباتك (Self-token) غير صالح أو انتهت صلاحيته. يرجى مراجعة القائمة عبر أمر `/token list`.',

    token_added: '- تم إضافة الحساب بنجاح: **{label}**',
    token_removed: '- تم حذف الحساب بنجاح.',
    token_list_title: '- الحسابات المسجلة للفحص',
    token_empty: '- لا يوجد حسابات مسجلة حالياً (يرجى إضافة توكن).',
    token_status_active: 'نشط',
    token_status_failed: 'فاشل / انتهى',
  },
  en: {
    quest_header: '## - {name}',
    meta_title: '- **Title:** {title}',
    meta_publisher: '- **Publisher:** {publisher}',
    meta_program: '- **Program:** {program}',
    meta_expires: '- **Expires:** {expiry}',
    expiry_none: 'No expiration',
    
    conditions_header: '## - Conditions',
    region: '- **Region:** {region}',
    age_requirement: '- **Age Requirement:** {age}',
    worldwide: 'Worldwide',
    all_ages: 'All ages',
    
    tasks_header: '## - Tasks',
    rewards_header: '## - Rewards',
    reward_type: '- **Type:** {type}',
    reward_name: '- **Name:** {name}',
    reward_quantity: '- **Quantity:** {quantity}',
    reward_code: '- **Code:** `{code}`',
    
    view_quest: 'View Quest',
    new_quest_ping: '- {target} New Quest Detected!',
    
    status_title: '- EnzoQuests Status',
    status_health: '- **Health:** Online',
    status_uptime: '- **Uptime:** {uptime}',
    status_total_quests: '- **Total Quests:** {count}',
    status_last_poll: '- **Last Poll:** {lastPoll}',
    status_active_tokens: '- **Active Accounts:** {count}',
    
    check_started: '- Starting quest check...',
    check_finished: '- Check finished. Found {count} new quest(s).',
    
    last_quests_title: '- Recently Detected Quests',
    no_quests_found: '- No quests found in database yet.',

    fetching_quest: 'Fetching quest data',
    quest_not_found: 'Quest not found',
    notification_sent: 'Test notification sent successfully!',
    
    webhook_added: '- Webhook added successfully: **{name}**',
    webhook_removed: '- Webhook removed successfully.',
    webhook_list_title: '- Currently Registered Webhooks',
    webhook_empty: '- No webhooks found currently.',
    
    settings_updated: '- Settings updated successfully: **{key}** -> `{value}`',
    ping_target_label: 'Custom Ping Target',
    
    token_alert_title: '- Critical Token Alert',
    token_alert_body: 'One of your accounts (Self-token) is invalid or expired. Check `/token list`.',

    token_added: '- Token added successfully: **{label}**',
    token_removed: '- Token removed successfully.',
    token_list_title: '- Accounts Registered for Polling',
    token_empty: '- No tokens registered yet.',
    token_status_active: 'Active',
    token_status_failed: 'Failed / Expired',
  }
};

function t(key, params = {}, lang = 'ar') {
  let str = translations[lang]?.[key] || translations['en']?.[key] || key;
  for (const [p, val] of Object.entries(params)) {
    str = str.replace(`{${p}}`, String(val));
  }
  return str;
}

module.exports = { t };
