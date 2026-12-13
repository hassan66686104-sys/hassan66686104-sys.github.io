export const shopItems = [
  { id: 'seat-choice', name: 'اختيار المقعد', description: 'اختيار مقعد متاح لحصة واحدة.', price: 10 },
  { id: 'activity-leader', name: 'قائد النشاط', description: 'قيادة نشاط صفي واحد.', price: 15 },
  { id: 'closing-choice', name: 'اختيار النشاط الختامي', description: 'اختيار نشاط ختامي من الخيارات المتاحة.', price: 12 },
  { id: 'vip-lesson', name: 'VIP لحصة واحدة', description: 'المعلم يمنح الامتياز يدويًا، ولا يغيّر الشراء رتبة الطالب تلقائيًا.', price: 25 },
  { id: 'class-helper', name: 'مساعد المعلم', description: 'المساعدة في تنظيم نشاط واحد.', price: 8 },
  { id: 'pick-quiz-theme', name: 'اختيار موضوع المراجعة', description: 'اختيار موضوع من قائمة المراجعة.', price: 10 },
]
export const shopPriceValid = value => Number.isInteger(value) && value >= 1 && value <= 9999
export const shopItemById = id => shopItems.find(item => item.id === id)
