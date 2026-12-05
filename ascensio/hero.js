/* Ascensio – héros : caractéristiques, compétences, équipement, butin et combats au tour par tour.
   Le héros tire sa base des vraies stats du joueur (Force, Endurance, Agilité, Esprit) et de son niveau.
   Le joueur gère ensuite ses points de caractéristique, ses compétences et son équipement.
   Les monstres d'un donjon ne s'affrontent qu'après la vraie séance. */
var RAR=[{n:'Commun',m:1,col:'#a9bccf'},{n:'Rare',m:1.45,col:'#4db8ff'},{n:'Épique',m:2,col:'#c08bff'},{n:'Légendaire',m:2.7,col:'#ffc857'}];
var SLOTS=[{k:'arme',n:'Arme',b:['Épée','Hache','Lance','Dague','Marteau']},{k:'tete',n:'Tête',b:['Casque','Heaume']},{k:'torse',n:'Torse',b:['Armure','Cuirasse','Manteau']},{k:'pieds',n:'Pieds',b:['Bottes','Jambières','Grèves']},{k:'bijou',n:'Bijou',b:['Amulette','Anneau','Talisman']},{k:'bouclier',n:'Bouclier',b:['Bouclier'],lv:8}];
/* Armurerie : images dans www/armes/<type>-<variante>.png. Variante 1 = commun, 2 = rare, 3 = épique et légendaire.
   lv : niveau où le type commence à tomber ; m : multiplicateur d'attaque ; t : bonus propres au type. */
var ARM={
  epee:{n:'Épée',lv:1,m:1,t:[],v:['Épée d’améthyste','Épée d’acier','Épée de givre']},
  dague:{n:'Dague',lv:3,m:.8,t:[{k:'crit',v:6}],v:['Dague d’acier','Dague azur','Dague spectrale']},
  hache:{n:'Hache de bataille',lv:6,m:1.1,t:[{k:'crit',v:3}],v:['Hache de givre','Hache sanglante','Hache d’émeraude']},
  bouclier:{n:'Bouclier',lv:8,s:'bouclier',t:[],v:['Bouclier épineux','Bouclier azur','Bouclier fracturé']},
  marteau:{n:'Marteau',lv:12,m:1.25,t:[{k:'dodge',v:-3}],v:['Marteau de bronze','Marteau d’améthyste','Marteau de foudre noire']},
  baton:{n:'Bâton magique',lv:16,m:.7,t:[{k:'soin',v:15}],v:['Bâton de rubis','Bâton d’émeraude','Sceptre écarlate']},
  epeelongue:{n:'Épée longue',lv:20,m:1.15,t:[{k:'vamp',v:2}],v:['Lame de sang','Lame de glace','Lame de foudre noire']},
  faux:{n:'Faux',lv:25,m:1.2,t:[{k:'vamp',v:4}],v:['Faux spectrale','Faux de foudre noire','Faux de givre']}};
var CRISTAL={n:'Lame de Cristal',m:1.35,t:[{k:'crit',v:8},{k:'vamp',v:5}]};
function wkey(it){return it.u?'cristal':it.w?it.w+'-'+it.v:''}
function wsrc(it){var k=wkey(it);return k?'armes/'+k+'.png':''}
function tbon(it){return it.u?CRISTAL.t:it.w&&ARM[it.w]?ARM[it.w].t:[]}
function allAfx(it){return tbon(it).concat(it.a||[])}
function mark(it){var k=wkey(it);if(!k)return;var h=H();h.arm=h.arm||{};h.arm[k]=1}
/* Bonus spéciaux des objets rares (1), épiques (1, plus fort) et légendaires (2). Valeurs par rareté [rare, épique, légendaire]. */
var AFX={crit:{n:'Critique',u:' %',v:[2,4,6]},dodge:{n:'Esquive',u:' %',v:[2,4,6]},vamp:{n:'Vol de vie',u:' %',v:[2,3,5]},soin:{n:'Soins',u:' %',v:[8,15,25]},atkp:{n:'Attaque',u:' %',v:[3,6,9]},hpp:{n:'PV',u:' %',v:[3,6,9]}};
var THEME={quete_trx_amrap:'de Pierre',gobelins:'de Rouille',orcs:'de Croc',glace:'de Givre',demon:'de l’Abîme',tempete:'de Foudre',neant:'du Néant'};
var POWER={quete_trx_amrap:.75,gobelins:.85,orcs:1.38,glace:1.85,demon:2.15,tempete:2.3,neant:2.4};
var MON={quete_trx_amrap:['golem','#9aa5b8','#55607a'],gobelins:['gob','#74c46f','#3a7a3c'],orcs:['orc','#86a85a','#4b6130'],glace:['ice','#a8e8ff','#3f9fd6'],demon:['demon','#e5485d','#7a1d2a'],tempete:['dragon','#5fa6ff','#2a4fa8'],neant:['void','#9a8cff','#2b2466']};
var ELAN={E:0,D:.05,C:.1,B:.15,A:.2,S:.3};
var LOOT={E:[70,27,3,0],D:[60,33,7,0],C:[45,40,15,0],B:[30,45,23,2],A:[15,45,32,8],S:[5,40,40,15]};
var LBL={atk:'Attaque',hp:'PV',agi:'Agilité',esp:'Esprit'};
var ATTR=[{k:'atk',n:'Puissance',d:'+1 Attaque par point',v:1},{k:'hp',n:'Vitalité',d:'+5 PV par point',v:5},{k:'agi',n:'Agilité',d:'+1 Agilité par point : esquive et critique',v:1},{k:'esp',n:'Esprit',d:'+1 Esprit par point : soins et Lame d’Esprit',v:1}];
var SHARD=[2,5,12,30],UPC=[3,5,8,12],UPMAX=5;
var SK={
  pow:{n:'Frappe puissante',a:1,lv:1,max:3,cd:3,x:[1.8,2,2.2],t:'Dégâts ×X. Recharge 3 tours.'},
  stun:{n:'Coup étourdissant',a:1,lv:4,max:3,cd:4,x:[1.1,1.3,1.5],t:'Dégâts ×X et étourdit le monstre 1 tour : il perd son tour et son attaque en préparation. Recharge 4 tours.'},
  regen:{n:'Régénération',a:1,lv:8,max:3,cd:5,x:[8,11,14],t:'Rend X % des PV à chaque tour pendant 3 tours. Recharge 5 tours.'},
  rage:{n:'Rage',a:1,lv:12,max:3,cd:6,x:[30,40,50],t:'+X % d’attaque pendant 3 tours. Recharge 6 tours.'},
  spirit:{n:'Lame d’Esprit',a:1,lv:16,max:3,cd:3,x:[3,4,5],t:'Dégâts : 80 % de l’Attaque + Esprit ×X. Recharge 3 tours.'},
  counter:{n:'Contre-attaque',a:1,lv:22,max:3,cd:4,x:[60,80,100],t:'Le prochain coup reçu est divisé par deux et X % des dégâts sont renvoyés. Recharge 4 tours.'},
  exec:{n:'Exécution',a:1,lv:30,max:3,cd:4,x:[2.5,3,3.5],t:'Dégâts ×X si le monstre a moins de 30 % de PV, sinon ×1,2. Recharge 4 tours.'},
  stone:{n:'Peau de pierre',a:0,lv:2,max:3,x:[5,10,15],t:'−X % de dégâts reçus.'},
  instinct:{n:'Instinct',a:0,lv:6,max:3,x:[4,8,12],t:'+X % d’esquive.'},
  prec:{n:'Précision',a:0,lv:10,max:3,x:[5,10,15],t:'+X % de critique.'},
  medit:{n:'Méditation',a:0,lv:14,max:2,x:[1,2],t:'+X soin(s) par combat.'},
  vamp:{n:'Vampirisme',a:0,lv:20,max:3,x:[5,10,15],t:'Récupère X % des dégâts infligés.'}
};

function today(){return dstr(new Date())}
function H(){var h=S.hero;if(!h)h=S.hero={eq:{arme:{id:'start',s:'arme',n:'Épée d’entraînement',r:0,p:3,d:'quete_trx_amrap'}},inv:[]};
  h.pts=h.pts||{atk:0,hp:0,agi:0,esp:0};if(!h.arm){h.arm={};h.inv.concat(Object.keys(h.eq).map(function(k){return h.eq[k]})).forEach(function(it){var k=it&&(it.u?'cristal':it.w?it.w+'-'+it.v:'');if(k)h.arm[k]=1})}h.sk=h.sk||{pow:1};h.bar=h.bar||['pow'];h.sh=h.sh||0;return h}
function ptsFree(){var h=H(),u=0;for(var k in h.pts)u+=h.pts[k];return Math.max(0,(S.level-1)*3-u)}
function skFree(){var h=H(),u=0;for(var k in h.sk)u+=h.sk[k];return Math.max(0,1+Math.floor(S.level/2)-u)}
function slotsN(){return S.level>=20?4:S.level>=8?3:2}
function rk(id){return H().sk[id]||0}
function sx(id){var r=rk(id);return r?SK[id].x[r-1]:0}
function fr(v){return String(v).replace('.',',')}
function desc(id,r){return SK[id].t.replace('X',fr(SK[id].x[r-1]))}
function ep(it){return Math.round(it.p*(1+.1*(it.lv||0)))}
function iname(it){return it.n+(it.lv?' +'+it.lv:'')}
function itemStats(it){var p=ep(it);switch(it.s){
  case 'arme':var a=it.u?CRISTAL:ARM[it.w]||{m:1};return it.w==='baton'?{atk:Math.round(p*a.m),esp:Math.round(p*.6)}:{atk:Math.round(p*a.m)};
  case 'bouclier':return{hp:Math.round(p*2.5),agi:Math.round(p*.2)};
  case 'tete':return{hp:p*3,agi:Math.round(p*.2)};
  case 'torse':return{hp:p*5};
  case 'pieds':return{hp:Math.round(p*1.5),agi:Math.round(p*.5)};
  default:return{atk:Math.round(p*.4),esp:Math.round(p*.5)}}}
function statTxt(it){var x=itemStats(it);return Object.keys(x).filter(function(k){return x[k]}).map(function(k){return '+'+x[k]+' '+LBL[k]}).concat(allAfx(it).map(function(a){return (a.v<0?'':'+')+a.v+AFX[a.k].u+' '+AFX[a.k].n})).concat(it.s==='bouclier'?['−'+(4+it.v*3)+' % dégâts reçus']:[]).join(' · ')}
function rollAfx(r){if(r<1)return undefined;var ks=Object.keys(AFX),o=[],n=r===3?2:1;while(o.length<n){var k=ks[Math.floor(Math.random()*ks.length)];if(!o.some(function(a){return a.k===k}))o.push({k:k,v:AFX[k].v[r-1]})}return o}
function heroStats(){
  var h=H(),st=S.stats,L=S.level,pt=h.pts,b={atk:0,hp:0,agi:0,esp:0},sets={},A={crit:0,dodge:0,vamp:0,soin:0,atkp:0,hpp:0,red:0};
  SLOTS.forEach(function(s){var it=h.eq[s.k];if(!it)return;var x=itemStats(it);for(var j in x)b[j]+=x[j];allAfx(it).forEach(function(a){A[a.k]+=a.v});if(it.s==='bouclier')A.red+=4+(it.v||1)*3;if(it.id!=='start')sets[it.d]=(sets[it.d]||0)+1});
  var setB=0,setD=null;for(var d in sets)if(sets[d]>=3){var v=sets[d]>=5?.2:.1;if(v>setB){setB=v;setD=d}}
  var hurt=S.hurt===today(),m=(1+setB)*(hurt?.8:1);
  var r={atk:Math.round((8+3*L+4*Math.sqrt(st.force||0)+b.atk+pt.atk)*m*(1+A.atkp/100)),hp:Math.round((60+12*L+10*Math.sqrt(st.endurance||0)+b.hp+pt.hp*5)*m*(1+A.hpp/100)),
    agi:Math.round((3*Math.sqrt(st.agilite||0)+b.agi+pt.agi)*m),esp:Math.round((3*Math.sqrt(st.esprit||0)+b.esp+pt.esp)*m)};
  r.dodge=Math.max(0,Math.min(45,Math.round(3+r.agi*.4)+sx('instinct')+A.dodge));r.crit=Math.min(60,Math.round(5+r.agi*.35)+sx('prec')+A.crit);
  r.red=Math.min(.5,(sx('stone')+A.red)/100);r.vamp=(sx('vamp')+A.vamp)/100;
  r.heal=Math.round((r.hp*.25+r.esp*3)*(1+A.soin/100));r.pot=1+Math.floor(r.esp/8)+sx('medit');r.setB=setB;r.setD=setD;r.hurt=hurt;return r}
function foes(d){
  var s=POWER[d.id]||1,L=[],i=0;
  d.phases.forEach(function(p){if(p.type==='amrap'){L.push({n:p.nom,boss:false,k:.75+i*.08});i++}if(p.type==='boss')L.push({n:p.nom,boss:true,k:1})});
  return L.map(function(f){return{n:f.n,boss:f.boss,hp:Math.round(s*(70+30*d.niv)*(f.boss?2.4:f.k)),atk:Math.round(s*(14+4*d.niv)*(f.boss?1.3:f.k))}})}
function rollLoot(rk,d){
  var w=(LOOT[rk]||LOOT.E).slice();if(hasPrem())for(var i=1;i<4;i++)w[i]*=1.25;
  var tot=w.reduce(function(a,b){return a+b},0),x=Math.random()*tot,r=0;while(r<3&&x>=w[r]){x-=w[r];r++}
  return mkItem(r,d)}
function armOK(){return Object.keys(ARM).filter(function(k){return S.level>=ARM[k].lv&&!ARM[k].s})}
function mkItem(r,d,cr){var sls=SLOTS.filter(function(x){return !x.lv||S.level>=x.lv}),sl=sls[Math.floor(Math.random()*sls.length)],base=sl.b[Math.floor(Math.random()*sl.b.length)];
  var it={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),s:sl.k,n:base+' '+(THEME[d.id]||''),r:r,p:Math.max(1,Math.round((3+d.niv*.7)*RAR[r].m*(.9+Math.random()*.2))),d:d.id,lv:0,a:rollAfx(r)};
  var v=r<1?1:r<2?2:3;
  if(cr){it.s='arme';it.u='cristal';it.n=CRISTAL.n;it.r=3;it.a=undefined}
  else if(sl.k==='arme'){var ts=armOK(),w=ts[Math.floor(Math.random()*ts.length)];it.w=w;it.v=v;it.n=ARM[w].v[v-1]}
  else if(sl.k==='bouclier'){it.w='bouclier';it.v=v;it.n=ARM.bouclier.v[v-1]+' '+(THEME[d.id]||'')}
  mark(it);return it}

/* ---------- dessins : pixel art 8 bits ---------- */
var DEFS='<defs><filter id="gw" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
function shade(h,f){var n=parseInt(h.slice(1),16),r=n>>16,g=n>>8&255,b=n&255,t=f<0?0:255,p=Math.abs(f);
  return '#'+[r,g,b].map(function(v){return ('0'+Math.round(v+(t-v)*p).toString(16)).slice(-2)}).join('')}
// Dessine une grille de caractères en carrés (fusion des pixels voisins de même couleur sur une ligne).
function px(rows,pal,x0,y0,s,glow){var o='',gl='';
  rows.forEach(function(r,y){var x=0;while(x<r.length){var ch=r[x],n=1;
    while(x+n<r.length&&r[x+n]===ch)n++;
    if(ch!=='.'&&ch!==' '&&pal[ch]){var q='<rect x="'+(x0+x*s)+'" y="'+(y0+y*s)+'" width="'+n*s+'" height="'+s+'" fill="'+pal[ch]+'"/>';
      if(glow&&glow.indexOf(ch)>=0)gl+=q;else o+=q}
    x+=n}});
  return o+(gl?'<g filter="url(#gw)">'+gl+'</g>':'')}
function mir(rows){return rows.map(function(r){return r+r.split('').reverse().join('')})}

/* Héros original d'Ascensio : cheveux bleus, bandeau lumineux cyan.
   Dessin intégré : long manteau jusqu’au niveau 19, veste à capuche et aura à partir de « Éveillé » (niv. 20). Les formes et leurs niveaux sont dans FORMS. */
var EVO_LV=20;
// Formes du héros : niveau d'apparition et nom. Images : sprites/heros-1.png à heros-5.png
var FORMS=[[1,'Novice'],[15,'Recrue'],[20,'Éveillé'],[50,'Transcendant'],[100,'Ascendant']];
var HERO1=[
'........KKK...........',
'.....KKKhhhKK.........',
'....KhhhihhhhK........',
'...KhhhihhhhhhK.......',
'...KhhhhhhhhhhhK......',
'..KhhhhhhhhhhhhK......',
'..KhhhhhSSSSSShK......',
'...KhhSCCCCCCCCK......',
'...KhhSSSSESSSK.......',
'....KhSSSSSSSSK.......',
'....KKSSSSSmSK........',
'.....KKSSSSSKK........',
'....KTTKSSSKTTK.......',
'...KTTTRRRRRTTTK......',
'..KTTTTRRRRRTTTTKKKK..',
'..KTUTTRRRRRTTTTTTTSK.',
'..KTUTTRRRRRTTKKKKKK..',
'..KTUTKRRRRRKTTK......',
'..KSKTKLLGLLKTTK......',
'..KKKTKPPPPPKTTK......',
'..KUTTKPPPPPKTTTK.....',
'.KUTTTKPPKPPKTTTK.....',
'.KUTTTKPPKPPKTTTTK....',
'KUTTTKPPPKPPPKTTTK....',
'KUTTK.KPPKKPPKKTTTK...',
'KUKK..KPPK.KPPK.KKTK..',
'KK....KBBK.KBBBK..KK..',
'.....KBBBK.KBBBBK.....',
'.....KKKKK.KKKKKK.....'];
var HERO2=[
'.......K.KK...........',
'.....KKhKhhKK.........',
'....KhhhihhhhK........',
'...KhhhihhhhhhK.......',
'..KhhhhhhhhhhhhK......',
'.KhhhhhhhhhhhhhK......',
'..KhhhhhSSSSSShK......',
'...KhhSCCCCCCCCK......',
'..KThhSSSSESSSK.......',
'..KTTKSSSSSSSSK.......',
'..KTTTKSSSSmSK........',
'..KTTTYKSSSSKYK.......',
'..KTTTYYKSSKYYTK......',
'..KTTTTYDDDDYTTTK.....',
'..KTUTTTYDDDYTTTKKKK..',
'..KTUTTTCDDDCTTTTTTSK.',
'..KTUTTTCDDDCTTKKKKK..',
'..KTUTTKCDDDCKTK......',
'..KSKTTKYYGYYKTK......',
'...KKKKKPPPPPKKK......',
'......KPPPPPPK........',
'......KPPPKPPPK.......',
'.....KPPPK.KPPK.......',
'.....KPPPK.KPPPK......',
'.....KPPK...KPPK......',
'.....KPPK...KPPK......',
'.....KBBK...KBBBK.....',
'....KBwBK...KBwBBK....',
'....KKKKK...KKKKKK....'];
var HELM={casque:{x:0,y:0,r:[
'......KKKKKK..........',
'....KKHHHHHHKK........',
'...KHHIHHHHHHHK.......',
'..KHHIHHHHHHHHHK......',
'..KHHHHHHHHHHHHK......',
'..KHHHHHHHHHHHHK......',
'..KKKKKKKKKKKKKKK.....']},
heaume:{x:0,y:0,r:[
'......KKKKKK..........',
'....KKHHHHHHKK........',
'...KHHIHHHHHHHK.......',
'..KHHIHHHHHHHHHK......',
'..KHHHHHHHHHHHHK......',
'..KHHHHHHHHHHHHK......',
'..KHHHHHHHHHHHHK......',
'..KHHHHHKKKKKKKK......',
'..KHHHHHEEEEEEK.......',
'..KHHHHHKKKKKKK.......',
'...KHHHHHHHHHK........',
'....KKKKKKKKK.........']}};
var WEAP={
/* grande épée tenue pointe en bas */
epee:{x:16,y:12,r:[
'..KGK..',
'..KGK..',
'..KGK..',
'.......',
'KGGGGGK',
'.KKWKK.',
'..KWwK.',
'..KWwK.',
'..KwWK.',
'..KWwK.',
'..KWwK.',
'..KwWK.',
'..KWwK.',
'..KWwK.',
'..KWK..',
'...K...']},
hache:{x:17,y:4,r:[
'..K.....',
'.KbKKK..',
'.KbKWWK.',
'.KbKWWwK',
'.KbKWWWK',
'.KbKWWwK',
'.KbKWWK.',
'.KbKKK..',
'.KbK....',
'.KbK....',
'.KbK....',
'........',
'.KbK....',
'.KbK....',
'..K.....']},
lance:{x:17,y:0,r:[
'..K..',
'.KwK.',
'.KWK.',
'KWWWK',
'KKbKK',
'.KbK.','.KbK.','.KbK.','.KbK.','.KbK.','.KbK.','.KbK.','.KbK.','.KbK.','.KbK.',
'.....',
'.KbK.','.KbK.','.KbK.','.KbK.','.KbK.','.KbK.','.KbK.',
'..K..']}};
function heroForm(){var l=window.S?S.level:1,f=1;FORMS.forEach(function(x,i){if(l>=x[0])f=i+1});return f}
function heroPX(eq){
  var col=function(s){return eq[s]?RAR[eq[s].r].col:null},s=5,X=5,Y=5,f2=heroForm()>=3;
  var T=col('torse')||(f2?'#2456b0':'#1f6b86'),B=col('pieds')||(f2?'#20253a':'#6b4a2b'),Hc=col('tete')||'#9aa5b8',W=col('arme')||'#7fe8ff';
  var pal={K:'#0a0f1f',h:'#2d3f7a',i:'#5577d6',S:'#f2c39a',m:'#c98e6a',C:'#5ff0ff',E:'#0a0f1f',R:'#e8f1f8',D:'#1a1f33',Y:'#ffc857',
    T:T,U:shade(T,-.35),L:'#5a3d24',G:'#ffc857',P:f2?'#26304f':'#1d2b55',B:B,w:'#e8f1f8',H:Hc,I:shade(Hc,.45),W:W,b:'#7a5432'};
  var rows=f2?HERO2:HERO1,o='<ellipse cx="60" cy="150" rx="34" ry="4" fill="rgba(0,0,0,.55)"/>';
  if(f2){var a=rows.map(function(r){return r.replace(/[^.]/g,'A')});
    o+='<g opacity=".55" filter="url(#gw)" shape-rendering="crispEdges">'+[[-1,0],[1,0],[0,-1]].map(function(d){return px(a,{A:'#5ff0ff'},X+d[0]*s,Y+d[1]*s,s)}).join('')+'</g>'}
  o+='<g shape-rendering="crispEdges">'+px(rows,pal,X,Y,s,'C');
  if(eq.tete){var hm=/^Heaume/.test(eq.tete.n)?HELM.heaume:HELM.casque;pal.E='#5ff0ff';o+=px(hm.r,pal,X+hm.x*s,Y+hm.y*s,s,'E')}
  if(eq.bijou)o+=px(['J'],{J:col('bijou')},X+9*s,Y+14*s,s,'J');
  if(eq.bouclier&&eq.bouclier.w)o+='<image href="'+wsrc(eq.bouclier)+'" x="4" y="78" width="36" height="36" style="image-rendering:pixelated"/>';
  if(eq.arme&&(eq.arme.w||eq.arme.u))o+=wImg(eq.arme);
  else if(eq.arme){var wp=/^(Hache|Marteau)/.test(eq.arme.n)?WEAP.hache:/^Lance/.test(eq.arme.n)?WEAP.lance:WEAP.epee;
    pal.w=shade(W,.6);o+=px(wp.r,pal,X+wp.x*s,Y+wp.y*s,s,'Ww')}
  return o+'</g>'}
// Arme tenue dans la main avant (main = point 100,80). Les images de la planche pointent en haut à droite, manche en bas à gauche.
function wImg(it){var g=it.r>=2?' filter="url(#gw)"':'';
  if(it.u)return '<image href="'+wsrc(it)+'" x="80" y="72" width="41" height="70" style="image-rendering:pixelated"'+g+'/>';
  var z=it.w==='dague'?42:it.w==='baton'||it.w==='faux'||it.w==='epeelongue'?62:54;
  return '<image href="'+wsrc(it)+'" x="'+(100-z*.16)+'" y="'+(80-z*.84)+'" width="'+z+'" height="'+z+'" style="image-rendering:pixelated"'+g+'/>'}

/* Monstres : moitié gauche dessinée puis copiée en miroir (sauf le dragon), tournés vers le héros. */
var MSPR={
golem:{m:1,r:[
'......KKKKK',
'.....Kcdccc',
'.....Kclccc',
'.....Kceccc',
'.....Kccccc',
'..KKKKKdddd',
'.KlcccKcccc',
'KcccdcKcdcc',
'KcccccKcccc',
'KccdcKccccd',
'KdcccKccccc',
'KccdcKcdccc',
'KddddKccccc',
'.KKKKKcccdc',
'.....Kddddd',
'.....KcccK.',
'....KccccK.',
'....KddddK.',
'...KKKKKKK.']},
gob:{m:1,r:[
'KK.......KK',
'KcKK...KKcc',
'.KccKKKcccc',
'..KccccKecc',
'...KKcccccc',
'.....KKwcwc',
'......KKccc',
'.......Kddd',
'......Kdddd',
'.....Kcdddd',
'....KcKdddd',
'....KcKKddd',
'.......Kddd',
'.......KcK.',
'.......KcK.',
'......KKKK.'],x:[{x:2,y:7,r:['..K','.KgK','.KgK','KbbbK','.KbK','..K']}]},
orc:{m:1,r:[
'......KKKKK',
'.....Kccccc',
'.....KcKKKc',
'.....Kceccc',
'.....Kccccc',
'.....Kcwccc',
'......KwKKc',
'...KKKKdddd',
'..KddddKccc',
'.KdddddKccc',
'.KccdddKccc',
'.KccKddcccc',
'.KccKbbbbbb',
'.KccKdddddd',
'..KK.Kdddd.',
'.....KcccK.',
'.....KcccK.',
'....KddddK.',
'....KKKKKK.'],x:[{x:0,y:3,r:['.KKK.','KbbbK','KbKbK','KbbbK','.KbK.','.KbK.','.KbK.','.KbK.','.KbK.','.KbK.','..K..']}]},
ice:{m:1,e:'#ffffff',r:[
'..........K',
'.........Kw',
'........Kwl',
'.......Kwcc',
'......Kwccc',
'.....Kwcccc',
'.....Kcceec',
'.K...Kccccc',
'KwK..Kccccc',
'KwcK.Kdcccc',
'.KccKKdcccc',
'..KccKddccc',
'...KcKdddcc',
'....KKddddc',
'.....Kddddd',
'.....Kddddd',
'......Kdddd',
'......Kdddd',
'.......KKKK']},
demon:{m:1,r:[
'..K........',
'.KwK.......',
'.KwK.......',
'..KwK..KKKK',
'...KwKKcccc',
'....KKccccc',
'.....Kceccc',
'.....Kccccc',
'......Kcwcc',
'K.....KKccc',
'dK...Kccccc',
'ddK.Kcccccc',
'dddKccKcccc',
'ddddKcKcccc',
'dddK.Kccccc',
'ddK..Kddddd',
'dK...KcccK.',
'.....KcccK.',
'....KddddK.',
'....KKKKKK.']},
dragon:{m:0,cx:4,r:[
'...............K........',
'..............KdK.......',
'.............KdddK......',
'....KK......KdddddK.....',
'...KwcK....KdddddddK....',
'..KcccKK..KddddddddK....',
'.KcecccK.KdddddddddK....',
'KcccccccKKddddddddK.....',
'KwKwcccccKdddddK........',
'.K.KcccccKKKKK..........',
'....KKcccK..............',
'......KcccK.........KK..',
'......KccccKKKKKKKKKccK.',
'.....KcccccccccccccccK..',
'.....KccccclllllcccccK..',
'......KcccllllllcccK....',
'......KccKKKKKKKKccK....',
'......KcK.......KcK.....',
'.....KccK......KccK.....',
'.....KKKK......KKKK.....']},
void:{m:1,f:1,r:[
'.......KKKK',
'.....KKdddd',
'....Kdddddd',
'...Kddddddd',
'..Kddddwwww',
'..Kdddwwwww',
'.Kdddwwwccc',
'.Kdddwwwcpp',
'.Kdddwwwcpw',
'.Kdddwwwccc',
'..Kdddwwwww',
'..Kddddwwww',
'...Kddddddd',
'....Kdddddd',
'.....KdKddK',
'....KdKKdK.',
'...KdK.KdK.',
'...KdK..KdK',
'....KdK.KdK',
'.....K...K.']}};
var CROWN=['K.KK.KK.K','KGKGGKGKG'.slice(0,9),'KGGGGGGGK','KKKKKKKKK'];
function monPX(k,c,c2,boss){
  var d=MSPR[k]||MSPR.golem,s=5,rows=d.m?mir(d.r):d.r,w=rows[0].length,X=Math.round(60-w*s/2),Y=150-rows.length*s-(d.f?14:0);
  var pal={K:'#0a0f1f',c:c,d:c2,l:shade(c,.4),e:d.e||'#ffd35a',w:'#f4ecd8',g:'#c9d3dd',b:'#7a5432',p:'#14092a',G:'#ffc857'};
  var o='<ellipse cx="60" cy="152" rx="'+(boss?42:34)+'" ry="5" fill="rgba(0,0,0,.55)"/><g shape-rendering="crispEdges">';
  o+=px(rows,pal,X,Y,s,'e');
  (d.x||[]).forEach(function(x){o+=px(x.r,pal,X+x.x*s,Y+x.y*s,s)});
  if(boss){var cx=d.m?w/2:(d.cx||w/2);o+=px(CROWN,pal,Math.round(X+cx*s-22),Y-4*s-2,s)}
  return o+'</g>'}

/* ---------- images personnalisées (dossier www/sprites) ----------
   Une image déposée dans www/sprites remplace le dessin intégré. Voir www/sprites/LISEZMOI.md. */
var SPU=2;  // 1 pixel de l'image = 2 unités à l'écran (cadre héros 120 x 160)
var SPN={golem:'golem',gob:'gobelin',orc:'orc',ice:'glace',demon:'demon',dragon:'dragon',void:'neant'};
var SPI={};  // images trouvées : nom -> {src, w, h, n (nb d'images), v (secondes par image), m (miroir)}
(function(){
  var cfg=window.SPRITES||{},names=[];
  [1,2,3,4,5].forEach(function(f){names.push('heros-'+f);['epee','hache','lance'].forEach(function(a){names.push('heros-'+f+'-'+a)})});
  Object.keys(SPN).forEach(function(k){names.push('monstre-'+SPN[k],'boss-'+SPN[k])});
  names.forEach(function(nm){var c=cfg[nm]||{},im=new Image();
    im.onload=function(){var n=Math.max(1,c.images|0||1);
      SPI[nm]={src:im.src,w:im.naturalWidth,h:im.naturalHeight,n:n,v:+c.vitesse||.2,m:!!c.miroir,dy:+c.decalage||0,hd:c.hd!=null?!!c.hd:im.naturalHeight>200};
      try{if($('hsv'))renderHero();if(F&&F.f)draw()}catch(e){}};
    im.src='sprites/'+nm+'.png'})})();
/* Portrait facultatif (sprites/portrait.png) : affiché dans l'hexagone de niveau du HUD. */
(function(){var im=new Image();im.onload=function(){var x=document.querySelector('#hud .hex');if(x){x.classList.add('pt');x.style.setProperty('--pt','url("'+im.src+'")')}};im.src='sprites/portrait.png'})();
/* Les images d'armes en haute définition (plus de 128 px) sont lissées au lieu d'être pixelisées. */
document.addEventListener('load',function(ev){var t=ev.target;if(t&&t.tagName==='IMG'&&t.naturalWidth>128)t.style.imageRendering='auto'},true);
function spSVG(nm){var e=SPI[nm];if(!e)return '';
  // Illustration HD (plus de 200 px de haut) : mise à l'échelle pour tenir dans le cadre, rendu lissé
  var fw=e.w/e.n,k=e.hd?Math.min(150/fw,(nm.indexOf('boss')===0?132:146)/e.h):SPU,w=fw*k,h=e.h*k,x=60-w/2,y=150-h+e.dy*k,an='';
  if(e.n>1){var v=[];for(var i=0;i<e.n;i++)v.push(-i*fw);an='<animate attributeName="x" values="'+v.join(';')+'" dur="'+(e.n*e.v)+'s" calcMode="discrete" repeatCount="indefinite"/>'}
  var o='<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" viewBox="0 0 '+fw+' '+e.h+'" overflow="hidden" preserveAspectRatio="none"><image href="'+e.src+'" width="'+e.w+'" height="'+e.h+'" style="image-rendering:'+(e.hd?'auto':'pixelated')+'">'+an+'</image></svg>';
  return e.m?'<g transform="translate(120 0) scale(-1 1)">'+o+'</g>':o}
function heroSVG(eq){
  var f=heroForm(),a=eq.arme?(/^(Hache|Marteau)/.test(eq.arme.n)?'hache':/^Lance/.test(eq.arme.n)?'lance':'epee'):'',
    // image la plus précise disponible ; sans dessin pour la forme 2, celui de la forme 1 est utilisé
    nm=[];for(var k=f;k>=1;k--)nm.push('heros-'+k+'-'+a,'heros-'+k);
    nm=nm.filter(function(n){return SPI[n]})[0]||'heros-'+f;
  if(!SPI[nm])return heroPX(eq);
  // halo au sol de la couleur de la meilleure pièce équipée
  var best=-1;Object.keys(eq).forEach(function(k){if(eq[k])best=Math.max(best,eq[k].r)});
  return '<ellipse cx="60" cy="150" rx="34" ry="4" fill="rgba(0,0,0,.55)"/>'+(best>0?'<ellipse cx="60" cy="150" rx="30" ry="5" fill="'+RAR[best].col+'" opacity=".45" filter="url(#gw)"/>':'')+spSVG(nm)}
function monSVG(k,c,c2,boss){var n=SPN[k]||k,nm=boss&&SPI['boss-'+n]?'boss-'+n:'monstre-'+n;
  if(!SPI[nm])return monPX(k,c,c2,boss);
  return '<ellipse cx="60" cy="152" rx="'+(boss?42:34)+'" ry="5" fill="rgba(0,0,0,.55)"/>'+spSVG(nm)}

/* ---------- onglet Héros ---------- */
function heroBadge(){var b=document.querySelector('#tabs [data-go=h]');if(b)b.classList.toggle('alert',ptsFree()>0||skFree()>0||chN()>0||premChest())}
function hmsg(t){var e=$('hskm');if(e)e.textContent=t||''}
function renderHero(){
  var h=H(),r=heroStats();heroBadge();if(!$('hsv'))return;renderChests();renderArm();
  $('hsv').innerHTML=DEFS+'<g class="idle">'+heroSVG(h.eq)+'</g>';
  $('hst').innerHTML='<div class="row"><span class="dim">Niveau</span><b class="cnt" style="font-size:18px">'+S.level+'</b></div>'+
    [['Forme',(function(){var f=heroForm(),n=FORMS[f];return FORMS[f-1][1]+(n?' · évolue niv. '+n[0]:'')})()],['PV',r.hp],['Attaque',r.atk],['Esprit',r.esp],['Esquive',r.dodge+' %'],['Critique',r.crit+' %'],['Soins',r.pot+' × '+r.heal+' PV']].concat(r.red?[['Dégâts reçus','−'+Math.round(r.red*100)+' %']]:[]).map(function(x){return '<div class="row"><span class="dim">'+x[0]+'</span><b>'+x[1]+'</b></div>'}).join('')+
    (r.setB?'<p class="msg" style="color:var(--gold);margin:8px 0 0">Set '+esc(THEME[r.setD]||'')+' : +'+Math.round(r.setB*100)+' %</p>':'')+
    (r.hurt?'<p class="msg warn" style="margin:8px 0 0">Blessé aujourd’hui : −20 %</p>':'');
  var pf=ptsFree(),used=h.rs===today();
  $('hattr').innerHTML='<div class="row"><span class="dim">Points à répartir (3 par niveau)</span><b class="cnt'+(pf?' ok':'')+'" style="font-size:18px">'+pf+'</b></div>'+
    ATTR.map(function(a){return '<div class="it"><div><b>'+a.n+' · '+h.pts[a.k]+'</b><span class="dim">'+a.d+'</span></div><button class="pri" data-pa="'+a.k+'"'+(pf?'':' disabled')+' aria-label="Ajouter un point en '+a.n+'">+1</button></div>'}).join('')+
    '<button class="ghost" data-reset="1"'+(used?' disabled':'')+'>'+(used?'Réinitialisation déjà utilisée aujourd’hui':'Réinitialiser points et compétences')+'</button><p class="note">Une réinitialisation gratuite par jour : tous tes points te sont rendus.</p>';
  var sf=skFree(),n=slotsN(),row=function(id){var s=SK[id],k=rk(id),lock=S.level<s.lv,inb=h.bar.indexOf(id)>-1;
    return '<div class="it"><div><b>'+s.n+' · '+(lock?'niveau '+s.lv:'rang '+k+' / '+s.max)+'</b><span class="dim">'+desc(id,Math.max(1,k))+(k&&k<s.max?' Rang suivant : '+desc(id,k+1):'')+'</span></div>'+
    (lock?'':'<div class="skb">'+(k<s.max?'<button class="pri" data-sl="'+id+'"'+(sf?'':' disabled')+'>'+(k?'Améliorer':'Apprendre')+'</button>':'')+(s.a&&k?'<button data-sb="'+id+'"'+(inb?' class="on"':'')+'>'+(inb?'Dans la barre':'Équiper')+'</button>':'')+'</div>')+'</div>'};
  var ids=Object.keys(SK);
  $('hsk').innerHTML='<div class="row"><span class="dim">Points de compétence (1 tous les 2 niveaux)</span><b class="cnt'+(sf?' ok':'')+'" style="font-size:18px">'+sf+'</b></div>'+
    '<div class="row" style="margin-top:6px"><span class="dim">Barre de combat</span><span class="dim">'+h.bar.length+' / '+n+'</span></div><div class="chips" style="margin-bottom:6px">'+(h.bar.length?h.bar.map(function(id){return '<span class="chip">'+SK[id].n+'</span>'}).join(''):'<span class="dim">Vide</span>')+'</div>'+
    '<p class="msg" id="hskm" style="margin:0 0 4px"></p><h2 style="margin-top:14px">ACTIVES</h2>'+ids.filter(function(i){return SK[i].a}).map(row).join('')+
    '<h2 style="margin-top:14px">PASSIVES</h2>'+ids.filter(function(i){return !SK[i].a}).map(row).join('')+
    '<p class="note">Emplacements de barre : 2, puis 3 au niveau 8 et 4 au niveau 20.</p>';
  $('heq').innerHTML='<div class="row"><span class="dim">Éclats</span><b class="cnt" style="font-size:18px">'+h.sh+'</b></div>'+SLOTS.map(function(s){var it=h.eq[s.k],c=it?(it.lv||0)<UPMAX?((it.lv||0)+1)*UPC[it.r]:0:0;
    return '<div class="it"><div class="ich">'+(it?icon(it):'')+'<div><span class="dim">'+s.n+'</span>'+(it?'<b class="rar'+it.r+'">'+esc(iname(it))+'</b><span class="dim">'+RAR[it.r].n+' · '+statTxt(it)+'</span>':'<b class="dim">Vide</b>')+'</div></div>'+
    (it?'<div class="skb">'+(c?'<button class="pri" data-up="'+s.k+'"'+(h.sh>=c?'':' disabled')+'>Améliorer · '+c+' éclats</button>':'<span class="dim">Niveau max</span>')+'<button data-u="'+s.k+'">Retirer</button></div>':'')+'</div>'}).join('')+
    '<p class="note">Chaque amélioration donne +10 % aux stats de l’objet, jusqu’à +'+UPMAX+'. Recycle les objets inutiles pour gagner des éclats.</p>';
  var inv=h.inv.slice().sort(function(a,b){return b.r-a.r||ep(b)-ep(a)});
  $('hinv').innerHTML=(inv.length?inv.map(function(it){var cur=h.eq[it.s],cmp=!cur?'Emplacement vide':ep(it)>ep(cur)?'Mieux que l’équipé':ep(it)<ep(cur)?'Moins bien que l’équipé':'Équivalent';
    return '<div class="it"><div class="ich">'+icon(it)+'<div><b class="rar'+it.r+'">'+esc(iname(it))+'</b><span class="dim">'+RAR[it.r].n+' · '+statTxt(it)+'</span><span class="dim" style="font-size:13px">'+cmp+'</span></div></div><div class="skb"><button class="pri" data-e="'+it.id+'">Équiper</button><button data-x="'+it.id+'">Recycler · +'+SHARD[it.r]+'</button></div></div>'}).join(''):
    '<p class="msg">Aucun objet en réserve. Termine un donjon puis bats ses monstres pour gagner du butin.</p>')+'<p class="note">'+inv.length+' / 40 objets.</p>';
}
function equip(id){var h=H(),i=h.inv.findIndex(function(x){return x.id===id});if(i<0)return;var it=h.inv.splice(i,1)[0],old=h.eq[it.s];h.eq[it.s]=it;if(old)h.inv.push(old);save();sfx('ok');renderHero()}
document.addEventListener('click',function(ev){var b=ev.target.closest('#herow2 button,#hattr button,#hsk button,#heq button,#hinv button');if(!b||b.disabled)return;var h=H(),d=b.dataset;
  if(d.pa){if(ptsFree()>0){h.pts[d.pa]++;sfx('tick')}}
  else if(d.reset){if(h.rs===today())return;if(!d.arm){d.arm='1';b.textContent='Confirmer la réinitialisation';return}
    h.pts={atk:0,hp:0,agi:0,esp:0};h.sk={pow:1};h.bar=['pow'];h.rs=today();sfx('ok')}
  else if(d.sl){var s=SK[d.sl],k=rk(d.sl);if(skFree()<1||S.level<s.lv||k>=s.max)return;h.sk[d.sl]=k+1;if(s.a&&!k&&h.bar.length<slotsN())h.bar.push(d.sl);sfx('ok')}
  else if(d.sb){var i=h.bar.indexOf(d.sb);if(i>-1)h.bar.splice(i,1);else if(h.bar.length<slotsN())h.bar.push(d.sb);else{save();renderHero();hmsg('Barre pleine : retire d’abord une compétence.');return}sfx('tick')}
  else if(d.up){var it=h.eq[d.up];if(!it)return;var c=((it.lv||0)+1)*UPC[it.r];if((it.lv||0)>=UPMAX||h.sh<c)return;h.sh-=c;it.lv=(it.lv||0)+1;sfx('level')}
  else if(d.u){var it2=h.eq[d.u];if(it2){h.inv.push(it2);delete h.eq[d.u]}}
  else if(d.e){equip(d.e);return}
  else if(d.x){if(!d.arm){d.arm='1';b.textContent='Confirmer';setTimeout(function(){if(b.isConnected){d.arm='';b.textContent='Recycler · +'+SHARD[(h.inv.find(function(x){return x.id===d.x})||{r:0}).r]}},3000);return}
    var o=h.inv.find(function(x){return x.id===d.x});if(o){h.sh+=SHARD[o.r];h.inv=h.inv.filter(function(x){return x.id!==d.x})}}
  save();renderHero()});


/* ---------- armurerie : collection des armes ---------- */
function renderArm(){var e=$('harm');if(!e)return;var h=H(),got=h.arm||{},n=0,tot=0,o='';
  Object.keys(ARM).forEach(function(k){var A=ARM[k],lock=S.level<A.lv;
    o+='<div class="arr"><div class="row"><b>'+A.n+'</b><span class="dim">'+(lock?'niveau '+A.lv:'débloqué')+'</span></div><div class="arg">'+
    [1,2,3].map(function(v){var key=k+'-'+v,has=!!got[key];tot++;if(has)n++;
      return '<div class="arc'+(has?'':' no')+'" title="'+esc(has?A.v[v-1]:'Inconnu')+'"><img src="armes/'+key+'.png" alt=""><span>'+(has?esc(A.v[v-1]):lock?'Niv. '+A.lv:['Commun','Rare','Épique+'][v-1])+'</span></div>'}).join('')+'</div></div>'});
  tot++;var cr=!!got.cristal;if(cr)n++;
  o+='<div class="arr"><div class="row"><b class="rar3">Arme unique</b><span class="dim">coffre légendaire</span></div><div class="arg"><div class="arc u'+(cr?'':' no')+'"><img src="armes/cristal.png" alt=""><span>'+(cr?'Lame de Cristal':'???')+'</span></div></div></div>';
  e.innerHTML='<div class="row"><span class="dim">Armes découvertes</span><b class="cnt" style="font-size:18px">'+n+' / '+tot+'</b></div>'+o+
  '<p class="note">Les nouveaux types d’armes tombent à partir de leur niveau. La rareté donne la variante : commune, rare, puis épique ou légendaire.</p>'}
/* ---------- coffres ---------- */
/* w : poids des raretés [commun, rare, épique, légendaire] ; g : rareté minimale garantie pour le 1er objet ; o : objets ; e : éclats [min, max] ; x : élixirs */
var CHEST=[
  {n:'Coffre en bois',w:[70,27,3,0],g:0,o:1,e:[2,5],x:0,c:['#a06a3c','#6b4224','#9aa5b8','#d9e2ea','#ffe9a8']},
  {n:'Coffre en fer',w:[35,48,15,2],g:1,o:2,e:[5,10],x:0,c:['#7c8aa3','#4a5670','#4db8ff','#bfe6ff','#bfe6ff']},
  {n:'Coffre doré',w:[10,45,37,8],g:2,o:2,e:[10,20],x:1,c:['#e0a93a','#9a6b17','#e5485d','#ffd6dc','#fff2c0']},
  {n:'Coffre légendaire',w:[0,30,50,20],g:3,o:3,e:[25,40],x:2,c:['#5b3fa8','#2b1d5e','#ffc857','#fff2c0','#ffe08a']}];
var CHL=['..KKKKKK','.Kwwwwww','Klwwwwww','Kbbbbbbb','Kwwwwwww','KdddddKK','KbbbbbKg','KdddddKg','KwwwwwwK','Kwwwwwww','Kbbbbbbb','Kddddddd','KKKKKKKK'];
var CHO=['..KKKKKK','.Kdddddd','Kbbbbbbb','Kddddddd','KKKKKKKK','Kyyyyyyy','KyyyyyKK','KbbbbbKg','KdddddKg','KwwwwwwK','Kwwwwwww','Kbbbbbbb','Kddddddd','KKKKKKKK'];
function chestSVG(t,open){var c=CHEST[t].c,pal={K:'#0a0f1f',w:c[0],d:c[1],b:c[2],l:c[3],g:'#ffc857',y:c[4]},rows=mir(open?CHO:['................'].concat(CHL));
  return '<svg viewBox="0 0 96 84" aria-hidden="true"><g shape-rendering="crispEdges">'+px(rows,pal,0,0,6,'y')+'</g></svg>'}
/* Icônes pixel des objets, couleur = rareté */
var ICO={bouclier:['.KKKKKK.','KwwwwwwK','KwwwwwwK','KwwwwwwK','.KwwwwK.','.KwwwwK.','..KwwK..','...KK...'],arme:['......KK','.....KwK','....KwK.','K..KwK..','KKKwK...','.KbK....','KbKKK...','KK......'],
  tete:['..KKKK..','.KwwwwK.','KwwwwwwK','KwwwwwwK','KwKKKKwK','KwK..KwK','KK....KK','........'],
  torse:['.KK..KK.','KwwKKwwK','KwwwwwwK','.KwwwwK.','.KwwwwK.','.KwwwwK.','.KKKKKK.','........'],
  pieds:['..KKK...','..KwK...','..KwK...','..KwK...','..KwwKK.','..KwwwwK','..KKKKKK','........'],
  bijou:['KK....KK','.K....K.','..K..K..','...KK...','..KwwK..','.KwwwwK.','..KwwK..','...KK...']};
function icon(it){if(wkey(it))return '<img class="ico" src="'+wsrc(it)+'" alt="">';return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><g shape-rendering="crispEdges">'+px(ICO[it.s]||ICO.bijou,{K:'#0a0f1f',w:RAR[it.r].col,b:'#7a5432'},0,0,3)+'</g></svg>'}
function chN(){var c=H().ch||[0,0,0,0];return c[0]+c[1]+c[2]+c[3]}
// Donjon de référence pour le niveau des objets : le plus haut accessible au joueur
function chestD(){var L=DUNGEONS.filter(function(d){return S.level>=d.niv&&(d.niv<30||hasPal())});return L[L.length-1]||DUNGEONS[0]}
function giveChest(t,why){var h=H();h.ch=h.ch||[0,0,0,0];h.ch[t]++;save();heroBadge();
  notify('Coffre obtenu','<div style="width:96px;margin:6px auto">'+chestSVG(t,false)+'</div><p><b>'+CHEST[t].n+'</b></p><p>'+esc(why)+'</p><p class="dim">Ouvre-le dans l’onglet Héros.</p>')}
function rollChest(t){var C=CHEST[t],d=chestD(),h=H(),out={items:[],sh:0,x:C.x};
  for(var i=0;i<C.o;i++){var w=C.w.slice();if(hasPrem())for(var j=1;j<4;j++)w[j]*=1.25;
    var tot=w.reduce(function(a,b){return a+b},0),x=Math.random()*tot,r=0;while(r<3&&x>=w[r]){x-=w[r];r++}
    if(i===0)r=Math.max(r,C.g);out.items.push(mkItem(r,d,t===3&&i===0&&Math.random()<.15))}
  out.sh=C.e[0]+Math.floor(Math.random()*(C.e[1]-C.e[0]+1));
  out.items.forEach(function(it){if(h.inv.length<40)h.inv.push(it);else{out.sh+=SHARD[it.r];it.rec=1}});
  h.sh+=out.sh;h.elx=Math.min(9,(h.elx||0)+out.x);return out}
function chHTML(){if($('chov'))return;var d=document.createElement('div');d.id='chov';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');
  d.innerHTML='<div class="chw"><h2 id="chn" style="justify-content:center"></h2><div class="chs"><div class="rays" id="chr"></div><button id="chb" aria-label="Ouvrir le coffre"></button></div><p class="msg" id="chm" aria-live="polite"></p><div id="chl"></div><div id="cha"></div></div>';
  document.body.appendChild(d);
  d.addEventListener('click',function(ev){var b=ev.target.closest('button');if(!b||b.disabled)return;
    if(b.id==='chb')chOpen();else if(b.dataset.cq){d.classList.remove('on');renderHero()}else if(b.dataset.cn)chShow(+b.dataset.cn);
    else if(b.dataset.eq){equip(b.dataset.eq);b.textContent='Équipé ✔';b.disabled=true}})}
var CHT=-1,CHBUSY=false;
function chShow(t){chHTML();CHT=t;CHBUSY=false;var C=CHEST[t];$('chn').textContent=C.n.toUpperCase();$('chb').innerHTML=chestSVG(t,false);$('chb').disabled=false;
  $('chb').className='';$('chr').className='rays';$('chr').style.setProperty('--rc',RAR[C.g].col);
  $('chm').textContent='Touche le coffre pour l’ouvrir.';$('chl').innerHTML='';$('cha').innerHTML='<button class="ghost" data-cq="1">Plus tard</button>';$('chov').classList.add('on')}
async function chOpen(){var h=H();if(CHBUSY||!h.ch||h.ch[CHT]<1)return;CHBUSY=true;$('chb').disabled=true;$('cha').innerHTML='';
  $('chm').textContent='';$('chb').className='shake';sfx('tick');await wait(700);
  h.ch[CHT]--;var res=rollChest(CHT);save();
  $('chb').className='pop';$('chb').innerHTML=chestSVG(CHT,true);$('chr').className='rays on';sfx('level');STORE.buzz();
  var best=Math.max.apply(null,res.items.map(function(it){return it.r}));$('chr').style.setProperty('--rc',RAR[best].col);
  $('chm').textContent=best===3?'Objet légendaire !':best===2?'Objet épique !':'Le coffre s’ouvre…';
  var L=$('chl'),add=function(html){var e=document.createElement('div');e.className='it chi';e.innerHTML=html;L.appendChild(e)};
  for(var i=0;i<res.items.length;i++){await wait(350);var it=res.items[i],cur=h.eq[it.s];
    add('<div class="ich">'+icon(it)+'<div><b class="rar'+it.r+'">'+esc(it.n)+'</b><span class="dim">'+RAR[it.r].n+' · '+statTxt(it)+'</span><span class="dim" style="font-size:13px">'+(it.rec?'Inventaire plein : recyclé en éclats':!cur?'Emplacement vide':ep(it)>ep(cur)?'Mieux que l’équipé':'Pas mieux que l’équipé')+'</span></div></div>'+(it.rec?'':'<button class="pri" data-eq="'+it.id+'">Équiper</button>'));
    if(it.r>=2)sfx('ok')}
  await wait(300);add('<div><b>+'+res.sh+' éclats</b>'+(res.x?'<span class="dim">+'+res.x+' élixir'+(res.x>1?'s':'')+' : un soin en plus au prochain combat</span>':'')+'</div>');
  var more=h.ch[CHT]>0;$('cha').innerHTML=(more?'<button class="big" data-cn="'+CHT+'">OUVRIR LE SUIVANT ('+h.ch[CHT]+')</button>':'')+'<button class="'+(more?'ghost':'big')+'" data-cq="1">'+(more?'Fermer':'CONTINUER')+'</button>';CHBUSY=false}
function premChest(){return hasPrem()&&H().pc!==today()}
function renderChests(){var e=$('hch');if(!e)return;var h=H(),c=h.ch||[0,0,0,0];
  e.innerHTML='<div class="chg">'+CHEST.map(function(C,t){return '<button class="chc'+(c[t]?'':' none')+'" data-co="'+t+'"'+(c[t]?'':' disabled')+' aria-label="'+C.n+' : '+c[t]+'">'+chestSVG(t,false)+'<span>'+C.n.replace('Coffre ','')+'</span><b>× '+c[t]+'</b></button>'}).join('')+'</div>'+
  '<div class="row" style="margin-top:10px"><span class="dim">Élixirs (+1 soin en combat, 2 max par combat)</span><b>'+(h.elx||0)+'</b></div>'+
  (hasPrem()?(premChest()?'<button class="pri" data-pc="1" style="width:100%;margin-top:10px">Récupérer ton coffre en fer Premium du jour</button>':'<p class="note">Coffre Premium du jour récupéré. Reviens demain.</p>')
    :'<button class="ghost" data-act="pay" style="width:100%;margin-top:10px">Premium : un coffre en fer offert chaque jour</button>')+
  '<p class="note">Gagne des coffres en terminant la quête du jour (doré tous les 7 jours de série), toutes les missions dev perso, chaque niveau (en fer tous les 5 niveaux) et chaque donjon terminé.</p>'}
document.addEventListener('click',function(ev){var b=ev.target.closest('#hch button');if(!b||b.disabled)return;
  if(b.dataset.co)chShow(+b.dataset.co);
  else if(b.dataset.pc){if(!premChest())return;H().pc=today();save();giveChest(1,'Coffre Premium du jour');renderHero()}
  else if(b.dataset.act==='pay')paywall('premium')});
/* Sources de coffres */
(function(){
  var b=$('clear');if(b&&b.onclick){var oc=b.onclick;b.onclick=function(){var was=S.cleared;oc.apply(this,arguments);
    if(!was&&S.cleared){if(S.streak%7===0)giveChest(2,'Série de '+S.streak+' jours !');else giveChest(0,'Quête du jour accomplie.')}}}
  if(typeof dvSet==='function'){var od=dvSet;dvSet=function(m,v){var was=DV().bonus;od(m,v);if(!was&&DV().bonus)giveChest(0,'Toutes les missions dev perso du jour sont accomplies.')}}
})();
function lvChests(){var h=H();if(h.lvc==null){h.lvc=S.level;save();return}
  while(h.lvc<S.level){h.lvc++;giveChest(h.lvc%5===0?1:0,'Niveau '+h.lvc+' atteint.')}}

/* ---------- bouton dans l'onglet Donjon ---------- */
function fightBtn(){
  var T=S.trx;if(!T.res)return '';var d=curD(),f=S.fight;
  if(f&&f.date===today()&&f.d===d.id&&f.won)return '<p class="msg" style="color:var(--ok)">Monstres vaincus, butin obtenu.</p><button class="ghost" data-act="hero">Voir mon héros</button>';
  var el=ELAN[T.res.rang]||0;
  return '<button class="big" data-act="fight">AFFRONTER LES MONSTRES</button><p class="note">Ton élan de la séance (rang '+T.res.rang+') : +'+Math.round(el*100)+' % d’attaque pour ton héros.</p>'}

/* ---------- combat ---------- */
var F=null;
function cbHTML(){if($('cb'))return;var d=document.createElement('div');d.id='cb';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');
  d.innerHTML='<div class="cbw"><div class="row"><b id="cbn"></b><span class="dim" id="cbs"></span></div><div class="bar fh"><i id="cbfh"></i></div>'+
  '<div class="arena"><svg id="cba" viewBox="0 0 360 210" aria-hidden="true"></svg><div id="cbfx"></div></div>'+
  '<p class="msg" id="cbl" aria-live="polite"></p><div class="row"><span>Ton héros</span><span class="dim" id="cbhp"></span></div><div class="bar"><i id="cbhb"></i></div><p class="note" id="cbst" style="min-height:1.4em;margin:6px 0 0"></p>'+
  '<div class="cbb" id="cbb"></div><div id="cbend"></div><button class="ghost" id="cbq">Fuir</button></div>';
  document.body.appendChild(d);
  d.addEventListener('click',function(ev){var b=ev.target.closest('button');if(!b||b.disabled)return;if(b.dataset.c)act(b.dataset.c);else if(b.id==='cbq'||b.dataset.q)closeFight();else if(b.dataset.r)startFight();else if(b.dataset.eq){equip(b.dataset.eq);b.textContent='Équipé ✔';b.disabled=true}})}
function startFight(){
  var d=curD(),T=S.trx;if(!T.res)return;cbHTML();var hs=heroStats();
  var ex=Math.min(H().elx||0,2);
  F={d:d,foes:foes(d),i:0,hs:hs,hp:hs.hp,pot:hs.pot+ex,pb:hs.pot,ex:ex,cds:{},guard:false,charge:false,elan:ELAN[T.res.rang]||0,rage:null,regen:null,counter:0,busy:false,over:false};
  $('cbb').innerHTML='<button class="pri" data-c="atk">Attaquer</button><button data-c="grd">Garde</button><button data-c="heal">Soin</button>'+H().bar.map(function(id){return '<button class="sk" data-c="'+id+'">'+SK[id].n+'</button>'}).join('');
  newFoe();$('cbend').innerHTML='';$('cbb').style.display='';$('cbq').style.display='';$('cb').classList.add('on');
  log('Ton héros entre dans '+d.nom+'.');draw();upd()}
function newFoe(){var f=F.foes[F.i];F.f={n:f.n,boss:f.boss,hp:f.hp,max:f.hp,atk:f.atk,t:0,tele:false,stun:false}}
function closeFight(){$('cb').classList.remove('on');F=null;render()}
function draw(){var m=MON[F.d.id]||MON.quete_trx_amrap,f=F.f,sc=f.boss?1.2:1,bg='',i;
  for(i=0;i<7;i++)bg+='<rect y="'+i*24+'" width="360" height="24" fill="'+shade(m[2],-(.25+i*.1))+'"/>';
  for(i=0;i<14;i++)bg+='<rect x="'+((i*67+F.d.id.length*13)%352)+'" y="'+((i*29)%130+6)+'" width="4" height="4" fill="'+m[1]+'" fill-opacity=".35"/>';
  bg+='<rect y="168" width="360" height="42" fill="'+shade(m[2],-.75)+'"/><rect y="168" width="360" height="4" fill="'+shade(m[1],-.3)+'"/>';
  for(i=0;i<18;i++)bg+='<rect x="'+(i*20+(i%2?8:0))+'" y="'+(178+(i%3)*9)+'" width="8" height="4" fill="'+shade(m[2],-.55)+'"/>';
  $('cba').innerHTML=DEFS+'<g shape-rendering="crispEdges">'+bg+'</g>'+
  '<g transform="translate(36 22)"><g id="gh"><g class="idle">'+heroSVG(H().eq)+'</g></g></g>'+
  '<g transform="translate('+(f.boss?192:206)+' '+(f.boss?-10:22)+') scale('+sc+')"><g id="gm"><g class="idle i2">'+monSVG(m[0],m[1],m[2],f.boss)+'</g></g></g>'}
function upd(){var f=F.f;$('cbn').textContent=(f.boss?'Boss · ':'')+f.n;$('cbs').textContent=(F.i+1)+' / '+F.foes.length;
  $('cbfh').style.width=Math.max(0,f.hp/f.max*100)+'%';$('cbhb').style.width=Math.max(0,F.hp/F.hs.hp*100)+'%';$('cbhp').textContent=Math.max(0,Math.round(F.hp))+' / '+F.hs.hp+' PV';
  var st=[];if(F.rage)st.push('Rage '+F.rage.t);if(F.regen)st.push('Régénération '+F.regen.t);if(F.counter)st.push('Contre-attaque prête');if(F.guard)st.push('En garde');if(f.stun)st.push(f.n+' étourdi');$('cbst').textContent=st.join(' · ');
  [].forEach.call(document.querySelectorAll('#cbb button'),function(b){var c=b.dataset.c,cd=F.cds[c]||0;
    if(c==='heal')b.textContent='Soin ('+F.pot+')';else if(SK[c])b.textContent=SK[c].n+(cd?' ('+cd+')':'');
    b.disabled=F.busy||F.over||cd>0||(c==='heal'&&F.pot<1)})}
function log(t){$('cbl').textContent=t}
function anim(id,cl){var g=$(id);if(!g)return;g.classList.remove(cl);void g.getBoundingClientRect();g.classList.add(cl)}
function fx(txt,side,cl){var s=document.createElement('span');s.className='fx '+(cl||'');s.textContent=txt;s.style.left=(side==='m'?66:20)+'%';s.style.top='28%';$('cbfx').appendChild(s);setTimeout(function(){s.remove()},950)}
function roll(x){return Math.round(x*(.85+Math.random()*.3))}
function wait(ms){return new Promise(function(r){setTimeout(r,ms)})}
function heal(v){var g=Math.max(0,Math.min(F.hs.hp-F.hp,v));F.hp+=g;return Math.round(g)}
async function foeDead(){anim('gm','ko');await wait(500);
  if(F.i>=F.foes.length-1){win();return}
  heal(F.hs.hp*.3);F.i++;newFoe();draw();log((F.f.boss?'Le boss ':'')+F.f.n+' approche. Ton héros récupère 30 % de ses PV.');F.busy=false;upd()}
async function act(k){
  if(!F||F.busy||F.over)return;var f=F.f,hs=F.hs,sk=SK[k];
  if((F.cds[k]||0)>0||(k==='heal'&&F.pot<1))return;
  F.busy=true;upd();
  if(k==='heal'){F.pot--;if(F.pb>0)F.pb--;else if(F.ex>0){F.ex--;H().elx=Math.max(0,(H().elx||0)-1);save()}fx('+'+heal(hs.heal),'h','heal');log('Ton héros se soigne.');sfx('ok')}
  else if(k==='grd'){F.guard=true;F.charge=true;log('Ton héros se met en garde. Sa prochaine attaque sera renforcée.');sfx('tick')}
  else if(k==='regen'){F.regen={t:3,v:sx('regen')};log('Régénération : ton héros récupère des PV pendant 3 tours.');sfx('ok')}
  else if(k==='rage'){F.rage={t:3,v:sx('rage')};log('Rage : +'+sx('rage')+' % d’attaque pendant 3 tours.');sfx('level')}
  else if(k==='counter'){F.counter=sx('counter');log('Ton héros se prépare à contre-attaquer.');sfx('tick')}
  else{var rg=F.rage?1+F.rage.v/100:1,a=hs.atk*(1+F.elan)*rg,m=1,extra='';
    if(k==='pow')m=sx('pow');else if(k==='stun')m=sx('stun');else if(k==='exec')m=f.hp/f.max<.3?sx('exec'):1.2;
    var dm=k==='spirit'?roll(a*.8+hs.esp*sx('spirit')):roll(a)*m;dm*=F.charge?1.3:1;F.charge=false;
    var cr=Math.random()*100<hs.crit;if(cr)dm*=1.6;dm=Math.round(dm);
    anim('gh','a');await wait(180);anim('gm','h');f.hp-=dm;fx((cr?'Critique ! ':'')+dm,'m',cr?'crit':'');
    if(hs.vamp){var v=heal(dm*hs.vamp);if(v)extra+=' +'+v+' PV.'}
    if(k==='stun'){f.stun=true;if(f.tele){f.tele=false;extra+=' Son attaque est interrompue !'}}
    log((sk?sk.n:'Attaque')+' : '+dm+' dégâts.'+extra);sfx(cr?'level':'tick')}
  if(sk&&sk.cd)F.cds[k]=sk.cd;
  upd();await wait(650);
  if(f.hp<=0){await foeDead();return}
  f.t++;var dmg=0,big=false;
  if(f.stun){f.stun=false;log(f.n+' est étourdi et perd son tour.')}
  else if(f.tele){dmg=roll(f.atk*1.9);f.tele=false;big=true}
  else if(f.t%(f.boss?3:4)===0){f.tele=true;log(f.n+' prépare une attaque dévastatrice. Mets-toi en garde ou étourdis-le !');sfx('warn')}
  else dmg=roll(f.atk);
  if(dmg){anim('gm','al');await wait(180);
    if(Math.random()*100<hs.dodge){fx('Esquive','h','miss');log(big?'Ton héros esquive l’attaque dévastatrice !':'Ton héros esquive !')}
    else{var rf=0;if(F.guard)dmg*=.4;dmg*=1-hs.red;if(F.counter){dmg*=.5;rf=Math.round(dmg*F.counter/100);F.counter=0}
      dmg=Math.round(dmg);anim('gh','h');F.hp-=dmg;fx('−'+dmg,'h','');
      if(rf){f.hp-=rf;anim('gm','h');fx(String(rf),'m','')}
      log((big?f.n+' déchaîne son attaque : ':f.n+' frappe : ')+dmg+' dégâts'+(F.guard?' (garde)':'')+'.'+(rf?' Contre-attaque : '+rf+' renvoyés.':''))}}
  F.guard=false;for(var c in F.cds)if(F.cds[c]>0)F.cds[c]--;
  if(F.rage&&--F.rage.t<=0)F.rage=null;
  if(F.regen&&F.hp>0){var g=heal(F.hs.hp*F.regen.v/100);if(g)fx('+'+g,'h','heal');if(--F.regen.t<=0)F.regen=null}
  if(F.hp<=0){upd();await wait(400);lose();return}
  if(f.hp<=0){upd();await foeDead();return}
  F.busy=false;upd()}
function win(){
  F.over=true;var d=F.d,rk=S.trx.res.rang,items=[rollLoot(rk,d)];if((rk==='A'||rk==='S')&&Math.random()<.35)items.push(rollLoot(rk,d));
  var h=H(),full=h.inv.length+items.length>40;items.forEach(function(it){if(h.inv.length<40)h.inv.push(it);else h.sh+=SHARD[it.r]});S.fight={date:today(),d:d.id,won:true};save();sfx('level');STORE.buzz();
  var ct=rk==='S'?(Math.random()<.25?3:2):rk==='A'?2:(rk==='B'||rk==='C')?1:0;setTimeout(function(){giveChest(ct,d.nom+' terminé avec le rang '+rk+'.')},400);
  $('cbb').style.display='none';$('cbq').style.display='none';log('Victoire ! Tous les monstres de '+d.nom+' sont vaincus.');upd();
  $('cbend').innerHTML='<h2 style="margin-top:6px">BUTIN</h2>'+items.map(function(it){var cur=h.eq[it.s];return '<div class="it"><div><b class="rar'+it.r+'">'+esc(it.n)+'</b><span class="dim">'+RAR[it.r].n+' · '+statTxt(it)+'</span><span class="dim" style="font-size:13px">'+(!cur?'Emplacement vide':ep(it)>ep(cur)?'Mieux que l’équipé':'Pas mieux que l’équipé')+'</span></div>'+(h.inv.some(function(x){return x.id===it.id})?'<button class="pri" data-eq="'+it.id+'">Équiper</button>':'')+'</div>'}).join('')+
    (full?'<p class="note">Inventaire plein : le surplus a été recyclé en éclats.</p>':'')+(hasPrem()?'':'<p class="note">Premium augmente de 25 % tes chances d’objets rares.</p>')+'<button class="big" data-q="1">CONTINUER</button>'}
function lose(){F.over=true;sfx('warn');$('cbb').style.display='none';$('cbq').style.display='none';upd();
  log('Défaite… '+F.f.n+' a eu raison de ton héros.');
  $('cbend').innerHTML='<p class="msg">Rejoue le combat ou renforce ton héros : répartis tes points, apprends des compétences, améliore ton équipement et vise un meilleur rang en donjon pour plus d’élan.</p><div class="g2" style="margin-top:12px"><button class="pri" data-r="1">Réessayer</button><button data-q="1">Quitter</button></div>'}
var _render=render;render=function(){_render();lvChests();heroBadge()};
render();
