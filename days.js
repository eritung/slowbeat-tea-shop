/* 每天早上三選一的狀況。lv：0 輕鬆 1 麻煩 2 很麻煩 */
{
const s=b=>`<svg viewBox="0 0 64 64" aria-hidden="true">${b}</svg>`,k='#3a2820',eye=(x,y,r=2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${k}"/>`,ln=(d,c=k,w=2.4)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
window.CATSVG=s(`<path d="M8 46Q2 40 6 31q3-5 6-1-3 8 5 12z" fill="#cf7d35"/><path d="M12 55Q9 32 32 31q23 0 21 24z" fill="#eb9b4c"/><path d="M24 33l2 8M32 31v9M40 33l-2 8" stroke="#c06e2a" stroke-width="3" stroke-linecap="round"/><path d="M29 26l1-15 9 6h8l9-6 1 15q1 14-14 14T29 26z" fill="#f3ab5e"/><path d="M39 17l2 6M43 16v7M47 17l-2 6" stroke="#c06e2a" stroke-width="2.4" stroke-linecap="round"/>${ln('M34 27q2.500 2.500 5 0M47 27q2.500 2.500 5 0')}<path d="M41.500 31h3l-1.500 2z" fill="#a8483c"/>${ln('M39 35q2 2 4 0 2 2 4 0',k,1.8)}<ellipse cx="24" cy="55" rx="7" ry="4" fill="#fff0dc"/><ellipse cx="42" cy="55" rx="7" ry="4" fill="#fff0dc"/>`);
window.EV={
mom:{n:'你媽來巡店',lv:0,s:'她說只是順路。她住三個縣市外。',bad:'每一杯的糖都被她偷偷降一級',good:'打烊時塞 $200 給你，不准推',bon:200,q:['媽：糖不要錢嗎','媽：你有沒有吃飯','媽：那個客人不錯，單身嗎','媽：冷氣開這麼強','媽：隔壁小孩都買房了','媽：我沒有要管你，我只是說說'],
 a:s(`<circle cx="32" cy="27" r="21" fill="#4d3328"/><circle cx="14" cy="16" r="6" fill="#4d3328"/><circle cx="50" cy="16" r="6" fill="#4d3328"/><circle cx="32" cy="7" r="7" fill="#4d3328"/><path d="M8 64q2-17 24-17t24 17z" fill="#d8607a"/><ellipse cx="32" cy="31" rx="14" ry="16" fill="#f2c7a2"/>${ln('M21 25l7 2M43 25l-7 2')}${eye(26,31)}${eye(38,31)}${ln('M27 40q5-4 10 0')}`)},
tilt:{n:'裝潢師傅說差不多',lv:0,s:'吧台昨天修好了。他說歪的是你的眼睛。',bad:'整間店斜一邊',good:'客人以為是設計，每杯多付 $6',plus:6,tilt:.1,
 a:s(`<g transform="rotate(-13 32 40)"><rect x="4" y="42" width="56" height="8" rx="2" fill="#d9a066"/><rect x="10" y="50" width="6" height="14" fill="#a86f3f"/><rect x="48" y="50" width="6" height="14" fill="#a86f3f"/><path d="M24 18h16l-3 24H27z" fill="#f6e6cf"/><path d="M25 27h14l-2 15H27z" fill="#c65c25"/></g><rect x="38" y="4" width="22" height="9" rx="3" fill="#f0c23b"/><rect x="45" y="6" width="8" height="5" rx="2.500" fill="#8fd08a"/><circle cx="46.500" cy="8.500" r="1.800" fill="#fff"/>`)},
god:{n:'財神爺託夢',lv:0,s:'「今天有一杯很旺。」祂說完就下線了。',bad:'沒說是哪一杯，做壞就飛了',good:'那一杯做到 90 分，拿 $288',luck:288,
 a:s(`<path d="M10 22q4-6 8-3v8zM54 22q-4-6-8-3v8z" fill="#f0c23b"/><path d="M17 25q0-19 15-19t15 19z" fill="#c8372d"/><circle cx="32" cy="14" r="4" fill="#f0c23b"/><ellipse cx="32" cy="32" rx="14" ry="13" fill="#f4cba6"/>${ln('M23 30q3-3 5 0M36 30q3-3 5 0')}<path d="M19 36q6 3 13 0 7 3 13 0-2 20-13 22-11-2-13-22z" fill="#3c2c26"/>${ln('M28 40q4 3 8 0','#f3a58c')}<path d="M44 50q2-6 8-3 6-3 8 3 0 7-8 9-8-2-8-9z" fill="#f0c23b"/>`)},
typo:{n:'菜單印錯了',lv:0,s:'印刷廠說重印要三天，道歉很誠懇。',bad:'今天每杯只能賣 $40',good:'客人不好意思催你，評價漲三倍快',pat:1.5,price:40,rep:3,
 a:s(`<rect x="12" y="5" width="40" height="54" rx="4" fill="#fff5e2" transform="rotate(4 32 32)"/>${ln('M21 16h23M20 24h15','#b79a80',3)}<text x="31" y="47" text-anchor="middle" font-size="19" font-weight="800" fill="#c8372d" font-family="sans-serif">$40</text>${ln('M17 52q14-6 30-1','#c8372d',3)}`)},
ice:{n:'製冰機說要放年假',lv:1,s:'它在這裡做了四年，一天都沒休過。',bad:'冰只有 10 份，再來要跟隔壁買，一份 $12',good:'客人很同情你，每杯多付 $10',plus:10,ice:10,
 a:s(`<rect x="13" y="12" width="38" height="46" rx="6" fill="#bcd6de"/><rect x="18" y="40" width="28" height="13" rx="3" fill="#7fa3b0"/><path d="M6 17q26-13 52 0-26 5-52 0z" fill="#e2b45c"/><path d="M19 13q3-11 13-11t13 11q-13 4-26 0z" fill="#efc673"/><rect x="18" y="23" width="12" height="8" rx="3.500" fill="${k}"/><rect x="34" y="23" width="12" height="8" rx="3.500" fill="${k}"/>${ln('M29 26h6')}${ln('M27 35q5 4 10 0')}`)},
cat:{n:'店貓上班了',lv:1,s:'職稱：副店長。工作內容：躺。',bad:'會躺在你要用的材料上，摸三下才走',good:'客人看貓就不急，每杯小費多 $8',plus:8,cat:1,pat:1.35,a:window.CATSVG},
tour:{n:'進香團的遊覽車停在門口',lv:1,s:'導遊說：「都點一樣，比較快。」',bad:'整車一起排隊，最多五個人同時瞪你',good:'全部點同一款，每杯多付 $8',plus:8,same:1,rush:1,
 a:s(`<rect x="4" y="16" width="56" height="34" rx="7" fill="#e06a3c"/><rect x="4" y="38" width="56" height="5" fill="#f5d06b"/><g fill="#d9eef2"><rect x="9" y="21" width="12" height="13" rx="2"/><rect x="24" y="21" width="12" height="13" rx="2"/><rect x="39" y="21" width="16" height="13" rx="2"/></g><g fill="#6d5146"><circle cx="15" cy="31" r="4"/><circle cx="30" cy="31" r="4"/><circle cx="47" cy="31" r="4"/></g><circle cx="17" cy="51" r="6" fill="${k}"/><circle cx="47" cy="51" r="6" fill="${k}"/><path d="M50 16V3l11 4-11 4" fill="#f0c23b" stroke="#a86f3f" stroke-width="2"/>`)},
kol:{n:'網紅來拍 47 張照片',lv:1,s:'第 46 張她眨眼了。',bad:'她那杯沒有 90 分，評價掉一大截',good:'做好了，評價大漲，再拿 $100 業配費',vip:{n:'網紅',lay:1,tip:100,ok:'發文了！這家先收藏',no:'嗯……我修一下圖好了',okd:'業配費 $100',nod:'評價掉了'},
 a:s(`<path d="M12 64q-3-46 20-50 23 4 20 50z" fill="#7b4a6d"/><ellipse cx="32" cy="31" rx="12" ry="14" fill="#f4cba6"/><path d="M20 28q2-13 14-13 9 1 10 13-10-1-14-8-3 6-10 8z" fill="#7b4a6d"/>${eye(27,32)}${ln('M34 32q3-2.500 5 0')}<ellipse cx="32" cy="39" rx="3" ry="2.400" fill="#cf4a5e"/><path d="M14 64q3-16 18-16t18 16z" fill="#f3b6c4"/><rect x="45" y="25" width="13" height="23" rx="3" fill="${k}" transform="rotate(10 51 36)"/><circle cx="50" cy="30" r="2.500" fill="#9cd2e6"/><path d="M57 14l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500z" fill="#ffe28a"/>`)},
ex:{n:'前任帶著現任來了',lv:2,s:'「你變了。」你只是換了一件圍裙。',bad:'他一直看錶，耐心比別人短',good:'他那杯做到 90 分，拿 $150 封口費',vip:{n:'前任',pat:.8,tip:150,ok:'……你過得不錯嘛。',no:'難怪會分手',okd:'封口費 $150',nod:'評價掉了'},
 a:s(`<path d="M2 64q1-18 16-18t16 18z" fill="#5f7f9c"/><path d="M30 64q1-18 16-18t16 18z" fill="#c9707f"/><circle cx="18" cy="30" r="13" fill="#f0c4a0"/><circle cx="46" cy="30" r="13" fill="#f6d2b2"/><path d="M5 29q0-17 14-16 12 0 12 13-9 1-14-5-4 6-12 8z" fill="#3d2a22"/><path d="M33 40q-4-28 13-27 17-1 13 27-3-8-4-15-10 0-13-5-2 10-9 20z" fill="#8a5434"/>${eye(14,32)}${eye(23,32)}${eye(42,32)}${eye(51,32)}${ln('M15 39h7')}${ln('M42 37q4 4 8 0')}<path d="M32 4c-4-5-10 0-6 5l6 6 6-6c4-5-2-10-6-5z" fill="#c8372d"/>${ln('M32 4l-2 4 4 2-2 4','#fff',1.8)}`)},
rival:{n:'隔壁開了「快半拍」',lv:2,s:'裝潢一樣，菜單一樣，連你的錯字都一樣。',bad:'客人一直看隔壁，耐心少四成',good:'每杯做到 95 分，多付 $15 表示忠誠',pat:.62,steal:15,q:['快半拍：買一送一啦','快半拍：我們才是創始店','快半拍：三十秒出杯','快半拍：老闆跟我是同學'],
 a:s(`<rect x="3" y="24" width="27" height="34" fill="#efd9bb"/><rect x="34" y="24" width="27" height="34" fill="#efd9bb"/><path d="M1 24l4-12h23l4 12z" fill="#7a4a30"/><path d="M32 24l4-12h23l4 12z" fill="#d23c2f"/><rect x="8" y="34" width="17" height="24" fill="#6d5146"/><rect x="39" y="34" width="17" height="24" fill="#6d5146"/>${ln('M9 18h15','#fff',3)}${ln('M40 18h15','#fff',3)}<path d="M50 28l-7 13h6l-3 12 11-16h-7l4-9z" fill="#ffd34d"/>`)},
dark:{n:'忘記繳電費',lv:2,s:'你跟客人說這叫「燭光茶飲」。',bad:'店裡很暗，材料看不清楚也沒有名字',good:'氣氛太好，每杯多付 $15',plus:15,dark:1,q:['客人：這家好有氣氛','客人：我是不是踩到什麼','客人：老闆你在哪裡'],
 a:s(`<circle cx="32" cy="24" r="24" fill="#ffcf6b33"/><circle cx="32" cy="22" r="15" fill="#ffcf6b55"/><path d="M32 6q11 13 6 20-6 6-12 0-4-8 6-20z" fill="#ff9d3b"/><path d="M32 15q5 7 2.500 11-2.500 3-5 0-2-4 2.500-11z" fill="#fff0b0"/>${ln('M32 27v5')}<path d="M23 32h18v22H23z" fill="#fff5e2"/><path d="M23 32h18v5q-3 6-5 0-3 9-6 1-4 4-7-1z" fill="#ecd9b8"/><ellipse cx="32" cy="55" rx="19" ry="5" fill="#a86f3f"/>`)},
fickle:{n:'選擇障礙互助會聚餐',lv:2,s:'報名表改了六次，最後大家都來了。',bad:'點完三秒就會改口，除非你已經開始倒',good:'他們很不好意思，每杯多付 $12',plus:12,fickle:1,q:['還是我喝她那個？','你們覺得呢','都可以，但不要那個'],
 a:s(`<path d="M8 64q3-18 24-18t24 18z" fill="#6f9a7c"/><circle cx="32" cy="32" r="17" fill="#f4cba6"/><path d="M14 31q0-20 18-20t18 20q-8-2-12-9-8 8-24 9z" fill="#4d3328"/>${ln('M22 29q3-3 6-1M36 27q4-1 6 2')}${eye(26,34)}${eye(39,34)}${ln('M26 42q3-3 6 0t6 0')}<g fill="none" stroke="#ffe28a" stroke-width="3" stroke-linecap="round"><path d="M50 7q6-4 8 1 0 4-4 5v3M6 9q5-4 7 1 0 3-3 5v2"/></g><circle cx="54" cy="21" r="1.900" fill="#ffe28a"/><circle cx="10" cy="22" r="1.900" fill="#ffe28a"/>`)}
};
}

/* 開店前自己決定的活動。t 來客倍數、pay 售價倍數、c 開辦費、per 每杯多花、rep 評價倍數、own 自創品項機率 */
window.PROMO={
none:{n:'不辦活動',s:'平平淡淡，也是一種風格',t:1},
off:{n:'全面九折',s:'其實是把零頭去掉',t:1.35,pay:.9},
flyer:{n:'請人發傳單',s:'他發給了隔壁店的客人',t:1.6,c:150},
bogo:{n:'買一送一',s:'送的那杯，他們通常不認識要給誰',t:2.4,pay:.6},
mine:{n:'自創品項日',s:'今天只推你自己亂調的東西',t:1.2,c:60,own:.92,need:1},
photo:{n:'打卡送小菜',s:'沒有人知道飲料店為什麼有小菜',t:1.3,per:6,rep:2},
rich:{n:'假裝很高級',s:'菜單加上英文，每杯貴三成',t:.6,pay:1.3},
yell:{n:'老闆親自叫賣',s:'喉嚨會沙啞，尊嚴也會',t:1.45,rep:.4}
};
