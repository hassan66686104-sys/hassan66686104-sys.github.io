# الفصل الذكي – Smart Classroom

منصة لإدارة الصف ومتابعة الطلاب: مقاعد تفاعلية، مؤشرات، مهام (Kanban)، درجات، مجموعات، مراقبة مباشرة، تقارير.

- الواجهة: React 18 + Vite + Tailwind CSS، رسوم Recharts، سحب وإفلات dnd-kit، Excel عبر SheetJS.
- الخلفية: Supabase (Postgres + Auth + Realtime). الجداول تبدأ بـ `sc_`، وكل جدول محمي بسياسات RLS بحيث لا يرى المعلم إلا بياناته.
- سجل التعديلات: جدول `sc_audit` يُملأ تلقائيًا بمشغلات قاعدة البيانات.
- الحفظ: كل تعديل يُطبَّق فورًا على الشاشة ويُرسل عبر صندوق صادر محفوظ في المتصفح (لا يضيع عند انقطاع الاتصال أو إغلاق الصفحة).

## التطوير

```bash
cd _src/smart-classroom
npm install
npm run dev      # تشغيل محلي
npm run build    # يبني الموقع في /smart-classroom/ بجذر المستودع (GitHub Pages)
```
