const el=id=>document.getElementById(id);
const stories=[
['Не хватает на платёж','Вы уже пропустили платёж?','От этого зависит, с каких цифр начнём.',
['Пока нет','Откройте график и посчитайте, сколько останется после жилья, еды и других обычных трат. Сравним эту сумму с ближайшим платежом.'],
['Да','Попросите у банка выписку с разбивкой на долг, проценты и штрафы. Посмотрим, как менялась сумма с первой просрочки.']],
['Пристав арестовал счёт','Деньги уже списали?','Арест и списание в приложении банка легко перепутать.',
['Да','Скачайте выписку за день списания. Мне важно увидеть, откуда пришли деньги и кому их перевели.'],
['Нет или не знаю','Откройте сведения об аресте в приложении банка. Найдите номер постановления и дату. По ним начнём разбираться, кто требует деньги.']],
['Боюсь потерять квартиру','Квартира в ипотеке?','Сначала выясним, есть ли у банка залог.',
['Да','Возьмите договор ипотеки и последний график. Обсудим, кто ещё подписал договор и сколько вы можете платить за жильё.'],
['Нет','Подготовьте выписку из ЕГРН, если она есть. Я спрошу, кому принадлежат доли и есть ли у вас другое жильё.']],
['Пришло письмо из суда','Что написано в заголовке?','Сохраните конверт или уведомление с датой получения. Проверьте, указан ли в письме срок ответа.',
['Судебный приказ','Запишите дату получения и номер дела. Начнём со сроков и выясним, согласны ли вы с суммой.'],
['Другое или не знаю','Найдите название суда, номер дела и дату заседания, если она есть. На встрече разберём, чего от вас ждёт суд.']]
];
function action(parent,label,fn){
 const b=document.createElement('button');b.textContent=label;b.onclick=fn;el(parent).append(b);return b
}
let generated='';
function compose(text){
 const field=el('message');
 if(!field.value||field.value===generated)field.value=text;
 else if(generated&&field.value.startsWith(generated))field.value=text+field.value.slice(generated.length);
 else field.value=text+'\n'+field.value.slice(0,499-text.length);
 generated=text;el('mail-hint').hidden=true;el('booking').showModal()
}
const letters=[
 ['Пока плачу вовремя, но на следующий платёж не хватает. Как попросить банк изменить график?', 'У меня уже есть просрочка. Как проверить начисленные штрафы и обсудить новый график?'],
 ['Пристав арестовал счёт, деньги уже списали. Как проверить, за что и на каком основании?', 'Вижу арест счёта в приложении банка. Как выяснить, кто требует деньги и было ли списание?'],
 ['Боюсь потерять квартиру в ипотеке. Какие у меня есть варианты?', 'Квартира не в ипотеке. Как понять, могут ли её продать из-за долгов?'],
 ['Мне пришёл судебный приказ. Как проверить срок для ответа?', 'Мне пришло письмо из суда. Помогите понять, что делать и сколько у меня времени.']
];
stories.forEach(([title,q,why,...answers],index)=>{
 const entry=action('options',title,()=>{
 el('pick').hidden=true;el('reply').hidden=false;el('result').hidden=true;
 el('question').textContent=q;el('reason').textContent=why;el('choices').replaceChildren();
 for(const [label,tip] of answers){
 const b=action('choices',label,()=>{
 for(const item of el('choices').children)item.setAttribute('aria-pressed',String(item===b));
 el('advice').textContent=tip;el('result').hidden=false;
 el('ask').onclick=()=>compose(letters[index][label===answers[0][0]?0:1]);
 el('result').scrollIntoView({block:'nearest'});
 });b.setAttribute('aria-pressed','false')
 }
 el('question').focus({preventScroll:true});
 el('back').onclick=()=>{el('reply').hidden=true;el('pick').hidden=false;entry.focus()}
 })
});
action('options','У меня другой вопрос',()=>compose(''));
el('price').onclick=()=>compose('Сколько стоит консультация и что в неё входит?');
