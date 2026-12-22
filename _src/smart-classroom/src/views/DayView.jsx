import { useEffect, useState } from 'react'
import { Btn } from '../components/ui'
import { Ico } from '../components/Icon'
import Logo from '../components/Logo'
import { loadLesson, lessonState, readOwnedTimetable, validTimetable } from '../lib/lesson'
import { todayISO } from '../lib/utils'
import { playHomeClick } from '../lib/sound'
import { boardMeta, columnProgress } from '../lib/taskBoard'
const shortcuts = [
  ['grades', 'm_grades', 'الدرجات', 'Grades', 'رصد ومتوسطات وتصدير', 'Enter grades, see averages and export', '#1f6fc5'],
  ['teams', 'trophy', 'الفرق والنقاط', 'Teams & points', 'نقاط وترتيب الفرق', 'Team points and rankings', '#d5a10e'],
  ['reports', 'm_reports', 'التقارير', 'Reports', 'إتقان وحضور ومتابعة', 'Mastery, attendance and follow-up', '#7c3aed'],
  ['class', 'm_seat', 'جلسة الطلاب', 'Seating', 'مقاعد تفاعلية ومجموعات', 'Interactive seating and groups', '#106d81'],
]
const localDate = (d) => {const copy=new Date(d);copy.setMinutes(copy.getMinutes()-copy.getTimezoneOffset());return copy.toISOString().slice(0,10)}
export default function DayView({lang,cls,idx,data,go,choose,openColumn,openStudent,onNew,owner,demo,timetable,threshold,taskBoardEnabled,homeTasks}){
 const en = lang === 'en', t = (ar, english) => en ? english : ar, dir = en ? 'ltr' : 'rtl'
 const [now,setNow]=useState(new Date());useEffect(()=>{const refresh=()=>setNow(new Date());const t=setInterval(refresh,30000);window.addEventListener('sc-timetable',refresh);return()=>{clearInterval(t);window.removeEventListener('sc-timetable',refresh)}},[])
 const day=todayISO(), k=`sc-day-dismiss:${owner}:${cls?.id}:${day}`
 const [hidden,setHidden]=useState({}); useEffect(()=>{setHidden({});if(!demo)try{setHidden(JSON.parse(localStorage.getItem(k)||'{}'))}catch{}},[k,demo]);
 if(!cls||!idx)return <section data-no-i18n dir={dir} onClickCapture={playHomeClick} className="max-w-xl mx-auto p-6 pb-24"><div className="bg-white border rounded-3xl p-6"><h1 className="text-2xl font-bold text-[#0b4767]">{t("ابدأ يومك في الفصل", "Start your classroom day")}</h1><ol className="mt-4 mb-5 list-decimal list-inside space-y-2"><li>{t("أنشئ فصلك الأول.", "Create your first class.")}</li><li>{t("أضف الطلاب أو استوردهم من Excel.", "Add students or import them from Excel.")}</li><li>{t("ابدأ تسجيل الحضور ورصد الدرجات.", "Start taking attendance and entering grades.")}</li></ol><Btn variant="primary" onClick={onNew}>{t("إنشاء فصل", "Create class")}</Btn></div>{homeTasks}</section>
 const schedule = !demo && owner ? readOwnedTimetable(owner) || timetable : null;
 const cfg=loadLesson(), ls=validTimetable(schedule) && schedule[now.getDay()]?.some(name=>typeof name==='string'&&name.trim()) ? lessonState(cfg,now,schedule) : null, per=ls?.period||ls?.next, ids=new Set(idx.students.map(s=>s.id));
 const dates=new Set();for(let n=0;n<18&&dates.size<7;n++){const d=new Date(now);d.setDate(d.getDate()-n);if(cfg.days.includes(d.getDay()))dates.add(localDate(d))}
 const att=[...data.sc_attendance.values()].filter(a=>ids.has(a.student_id));const todayAtt=att.filter(a=>a.day===day);const present=todayAtt.filter(a=>a.status==='present').length
 const taskInfo=(taskBoardEnabled ? idx.tasks : []).map(t=>({t,m:boardMeta(t)})).filter(x=>x.m), urgent=taskInfo.filter(({t,m})=>!m.done&&t.due_at?.slice(0,10)===day&&m.type==='homework')
 const unmarked=taskInfo.filter(({m})=>{const p=columnProgress(idx,m.columnId);return p?.total>0&&p.marked<p.total&&!m.done})
 const alerts=[];const people=new Set(); const add=(id,text,button,fn)=>alerts.push({id,text,button,fn});const note=(id,s,text,button,fn)=>{people.add(s.id);add(id+s.id,`${s.full_name}: ${text}`,button,fn)};
 if(ls?.period?.cls===cls.name&&!todayAtt.length&&ids.size)add('attendance',t('بدأت حصة هذا الصف ولم يُسجل حضور اليوم.', 'This lesson has started and attendance hasn’t been recorded.'),t('سجّل الحضور', 'Take attendance'),()=>go('class','attendance'))
 for(const {t,m} of urgent){const p=columnProgress(idx,m.columnId);if(p?.marked<p?.total)add(t.id,(en ? `Homework “${t.title}” is due today. Grades are missing for ${p.total-p.marked} students.` : `واجب «${t.title}» مستحق اليوم ولم يُرصد لـ ${p.total-p.marked} من الطلاب.`),(en ? 'Enter grades' : 'افتح الرصد'),()=>openColumn(cls.id,m.columnId))}
 const last=idx.tasks.filter(t=>t.due_at&&t.due_at.slice(0,10)<=day).sort((a,b)=>b.due_at.localeCompare(a.due_at)).slice(0,2);
 for(const s of idx.students){const assignments=idx.assignmentsByStudent.get(s.id)||[];if(last.length===2&&last.every(t=>{const a=assignments.find(a=>a.task_id===t.id);return a && ['not_started','started','working','help'].includes(a.status)}))note('missing-',s,t('لم يُسجَّل تسليم آخر مهمتين مستحقتين.', 'The last two assignments are marked as not submitted.'),t('افتح ملف الطالب', 'Open student profile'),()=>openStudent(s.id));
 const scores=idx.columns.map(c=>{const row=idx.grades.get(s.id)?.get(c.id), v=row?.score;return v!=null&&v!==''&&+c.max_score>0?{v:100*Number(v)/c.max_score,at:c.taken_on||c.created_at||''}:null}).filter(x=>x&&Number.isFinite(x.v)).sort((a,b)=>b.at.localeCompare(a.at));
 if(scores.length>=4){const avg=(a)=>a.reduce((n,x)=>n+x.v,0)/a.length;const dif=avg(scores)-avg(scores.slice(0,3));if(dif>=threshold)note('drop-',s,t(`متوسط آخر ثلاث درجات أقل من المتوسط العام بـ ${Math.round(dif)} نقطة مئوية.`, `The average of the last three grades is ${Math.round(dif)} percentage points below the overall average.`),t('افتح ملف الطالب', 'Open student profile'),()=>openStudent(s.id));}
 const n=new Set(att.filter(a=>a.student_id===s.id&&a.status==='absent'&&dates.has(a.day)).map(a=>a.day)).size;if(n>=2)note('absent-',s,t(`غياب ${n} مرات خلال آخر سبعة أيام دراسية.`, `Absent ${n} times in the last seven school days.`),t('عرض الحضور', 'View attendance'),()=>go('class','attendance'))}
 const dismiss=id=>{const next={...hidden,[id]:true};setHidden(next);if(!demo)try{localStorage.setItem(k,JSON.stringify(next))}catch{}}
 return <section data-no-i18n onClickCapture={playHomeClick} dir={dir} className="max-w-6xl mx-auto p-4 sm:p-6 pb-24" aria-label={t("يومك في الفصل", "Your day in class")}>
  <div className="sc-hero rounded-3xl p-4 sm:p-6 text-white bg-[#1f6fc5] flex items-center flex-wrap gap-4"><Logo size={56}/><div className="flex-1 min-w-44"><p className="sc-hero-greet">{new Date().getHours() < 12 ? t("صباح الخير 👋", "Good morning 👋") : t("مساء الخير 👋", "Good evening 👋")}</p><h1 className="text-3xl font-extrabold">{t("يومك في الفصل", "Your day in class")}</h1><p className="mt-1 font-bold"><bdi>{cls.name}</bdi></p><p className="text-sm">{per ? `${ls.period ? t('الحصة الآن', 'Current lesson') : t('الحصة القادمة', 'Next lesson')}: ${per.n}${per.cls?' · '+per.cls:''} (${per.s} – ${per.e})` : t('لا حصة حالية أو قادمة اليوم', 'No current or upcoming lesson today')}</p></div><Btn onClick={choose}>{t("تبديل الصف", "Switch class")}</Btn></div>
  <section aria-label={t("اختصارات الفصل", "Class shortcuts")} className="sc-class-shortcuts mt-4 rounded-3xl p-3 sm:p-4 lg:p-5">
   <h2 className="text-2xl lg:text-3xl font-extrabold text-[#0b4767] mb-3">{t("اختصارات الفصل", "Class shortcuts")}</h2>
   <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">{shortcuts.map(([key,ic,label,labelEn,desc,descEn,color])=><button key={key} onClick={()=>go(key)} className="sc-class-shortcut rounded-[22px] sm:rounded-[26px] border bg-white py-3 sm:py-4 lg:py-5 px-2 text-center text-[#0b4767]">
    <span className="sc-class-shortcut-icon grid place-items-center w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 rounded-2xl mx-auto mb-2 text-white" style={{background:color}}><Ico n={ic} size="29"/></span>
    <b className="block text-base lg:text-lg">{t(label, labelEn)}</b><span className="block mt-1 text-xs lg:text-sm text-slate-700">{t(desc, descEn)}</span>
   </button>)}</div>
  </section>
  {homeTasks}
  <div className="grid grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3 my-4">{[['check',t('حضور اليوم', 'Today’s attendance'),`${present}/${idx.students.length}`,()=>go('class','attendance')],...(taskBoardEnabled ? [['clipboard',t('واجبات اليوم', 'Homework due today'),urgent.length,()=>go('tasks')],['m_grades',t('مهام لم تُرصد', 'Ungraded tasks'),unmarked.length,()=>unmarked[0]?openColumn(cls.id,unmarked[0].m.columnId):go('tasks')]] : []),['users',t('يحتاجون متابعة', 'Students to follow up with'),people.size,()=>document.querySelector('#sc-day-attention')?.scrollIntoView({block:'start'})]].map(([ic,label,value,click])=><button key={label} onClick={click} className="sc-stat bg-white rounded-2xl border p-3 text-start shadow-sm text-[#0b4767]"><Ico n={ic}/><b className="block text-2xl mt-1">{value}</b><span className="font-bold">{label}</span></button>)}</div>
  <section id="sc-day-attention" className="bg-white rounded-2xl border shadow-sm p-4 scroll-mt-28"><h2 className="text-xl font-extrabold text-[#0b4767] mb-2">{t("يحتاج انتباهك", "Needs your attention")}</h2>{!alerts.some(a=>!hidden[a.id])&&<p className="text-slate-600">{t("لا تنبيهات ظاهرة الآن.", "No alerts right now.")}</p>}{alerts.filter(a=>!hidden[a.id]).map(a=><div className="flex flex-wrap items-center gap-2 py-2 border-t" key={a.id}><p className="flex-1 min-w-36">{a.text}</p><Btn onClick={a.fn}>{a.button}</Btn><Btn onClick={()=>dismiss(a.id)}>{t("إخفاء لليوم", "Hide for today")}</Btn></div>)}</section>

 </section>
}
