export const shopItems = [
  { id: 'seat-choice', icon: 'seat', tone: 'blue', name: 'اختيار المقعد', description: 'اختيار مقعد متاح لحصة واحدة.', price: 10 },
  { id: 'activity-leader', icon: 'crown', tone: 'orange', name: 'قائد النشاط', description: 'قيادة نشاط صفي واحد.', price: 15 },
  { id: 'closing-choice', icon: 'star', tone: 'violet', name: 'اختيار النشاط الختامي', description: 'اختيار نشاط ختامي من الخيارات المتاحة.', price: 12 },
  { id: 'vip-lesson', icon: 'trophy', tone: 'amber', name: 'VIP لحصة واحدة', description: 'المعلم يمنح الامتياز يدويًا، ولا يغيّر الشراء رتبة الطالب تلقائيًا.', price: 25 },
  { id: 'class-helper', icon: 'hand', tone: 'green', name: 'مساعد المعلم', description: 'المساعدة في تنظيم نشاط واحد.', price: 8 },
  { id: 'pick-quiz-theme', icon: 'book', tone: 'sky', name: 'اختيار موضوع المراجعة', description: 'اختيار موضوع من قائمة المراجعة.', price: 10 },
]
export const shopPriceValid = value => Number.isInteger(value) && value >= 1 && value <= 9999
export const shopItemById = id => shopItems.find(item => item.id === id)
