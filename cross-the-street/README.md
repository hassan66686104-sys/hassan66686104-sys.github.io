# اقطع الشارع

لعبة أسئلة ثلاثية الأبعاد تعمل في المتصفح: اقرأ السؤال، ثم اعبر الشارع المزدحم إلى لافتة الإجابة الصحيحة. فيها 17 مرحلة في أماكن من قطر، ووضع فريقين، ومحرر لإضافة أسئلتك.

## التشغيل

تحتاج اللعبة إلى خادم ويب، ولا تعمل بفتح `index.html` مباشرة. للتجربة على جهازك:

```
python3 -m http.server
```

ثم افتح `http://localhost:8000`. مكتبة three.js والخطوط تُحمّل من الإنترنت.

## الملفات

- `index.html`: اللعبة جاهزة للتشغيل
- `a/`: السيارات والشخصيات والأصوات
- `t/`: السماوات والخامات المصوّرة
- `src/`: الكود المصدري. بعد أي تعديل شغّل `python3 src/build.py`

الأسئلة التي تضيفها هنا والنتائج تُحفظ في متصفح الجهاز نفسه.

## الحقوق

المركبات التالية مرخّصة بموجب [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)، وعُدّلت هنا: تبسيط، ودمج الخامات، وإزالة الشعارات واللوحات، وتغيير الألوان والمقاسات.

**الخامات والسماوات والأشجار**: صور ومسوح حقيقية من [Poly Haven](https://polyhaven.com) و[ambientCG](https://ambientcg.com) برخصة CC0.

- **سيارة السيدان والسيارة الرياضية**: [Generic Sedan Car / Generic Sport Coupé Car](https://sketchfab.com/3d-models/generic-sedan-car-58c33766470d46e7b2aed542650494e5)، Márcio Meireles
- **سيارة الدفع الرباعي**: [MMC Generic Small SUV Car](https://sketchfab.com/3d-models/mmc-generic-small-suv-car-5db696c6ed5d4bdc87905c1040fa072a)، MMC Works
- **سيارة الأجرة والصالون**: [2014 Toyota Corolla E180 EU (with interior)](https://sketchfab.com/3d-models/2014-toyota-corolla-e180-eu-with-interior-36f95efb0585464cae43a25a3b3392e8)، Armored Wave
- **الحافلة**: [Low Poly Mercedes-Benz Citaro 530](https://sketchfab.com/3d-models/low-poly-mercedes-benz-citaro-530-881e83d1378c496eb8e42708a4ad3b96)، giosassets
- **الهاتشباك والبيك أب والجيب والعائلية**: [Generic passenger car pack](https://sketchfab.com/3d-models/20f9af9b8a404d5cb022ac6fe87f21f5)، Comrade1280
- **الشاحنة**: [LCT 3000 '95 - Low poly model](https://sketchfab.com/3d-models/663a0953c038434a918cb85725c88ffa)، Daniel Zhabotinsky
- **الفان**: [Shvan '92 - Low poly model](https://sketchfab.com/3d-models/09d718c9cf72401b8534d265a06a803f)، Daniel Zhabotinsky
- **الدراجة النارية**: [Motorcycle](https://sketchfab.com/3d-models/motorcycle-135b505f55bb4da0b82b8987a34443b2)، eriklys
- **الشخصيات وحركاتها والجمل**: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox)، رخصة MIT

Copyright (c) 2020 Microsoft. Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

- **اليد والنخيل والعشب**: MakeHuman وNobiax وPoly Haven، ملكية عامة CC0
- **أصوات المارة والزامور والفرامل**: مولّدة بالذكاء الاصطناعي عبر ElevenLabs
