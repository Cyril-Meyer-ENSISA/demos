'use strict';
const $ = id => document.getElementById(id), ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const FREQUENCIES = {
  fr: [.07636,.00901,.03260,.03669,.14715,.01066,.01066,.00737,.07529,.00613,.00049,.05456,.02968,.07095,.05796,.02521,.01362,.06693,.07948,.07244,.00631,.01838,.00049,.00427,.00128,.00326],
  en: [.082,.015,.028,.043,.127,.022,.020,.061,.070,.0015,.008,.040,.024,.067,.075,.019,.001,.060,.063,.091,.028,.010,.024,.0015,.020,.0007]
};
const NGRAMS = {
 fr:{bi:`ES LE DE EN ON NT RE AN LA ER TE EL SE TI UR ET NE IS ED OU AR IN IT ST QU NS AI ME RA IE EM CO UE TR TA CE EC IL EU UN SS ND RI AT OR CH TI ON LA PA AU SI SO AL IR UT CA IC PL CI GE AM MO SA IO SD RS TD DA SP OM EA AC EE OI PE SU SL AP DI NI LO TU NO NN MI LU AV VI RD FI VA BO DR AG IQ CT TT EF UX UL OL HA PH`.split(' '),tri:`ENT LES ION DES EDE QUE EST TIO ANT PAR MEN CON EME ANS ONS ESD TDE NDE OND NTE IQU DAN ESE IRE ESS ESP IEN ELE ELL ESA COM POU ECO SLE NCE TEN ALE AIT AIS NES ILL SSE TLE RLE NTR SEN REN BLE LAR PRE NSE DEN DEM ETA EPO OIR SLA SOU DUN RAI LIS COU DER LEU DIN ODU AMP ICH ERU AND ENT ION DES QUE EST TIO ANT PAR MEN RES TRE OUR EUR NDE ONS AIT RES EAU SQU TES MME UEL TAI URE ERA LEM CES INE TOU EMA ILL NNE TER CHE EPA ONN OIS BLE PRES TAIT MAIS SQUE PLUS LEUR ANSL ENTR AVEC DELE PART`.split(' ')},
 en:{bi:`TH HE IN ER AN RE ES ON ST NT EN AT ED ND TO OR EA TI AR TE NG AL IT AS IS HA ET SE OU OF LE SA VE RO RA RI HI NE ME DE CO TA EC SI LL SO NA LI LA EL MA DI IC RT NS RS IO OM CH OT CA CE HO BE TT FO TS SS NO EE EM AC IL DA NI UR WA SH EI AM TR DT US LO PE UN NC WI UT AD EW OW GE EP AI LY OL FT OS PR WE DO MO ID IE MI PA FI PO WH IR AY GA SC KE EV SP IM OP DS LD SU IA GH PL EB IG VI IV RE RI TR`.split(' '),tri:`THE AND ING HER THA HAT ERE HIS ENT DTH WAS ETH NTH TTH YOU THI ITH OTH FOR ION HES NOT INT WIT SHE TER EDT ALL ERS FTH OFT NCE VER ESS EAN STH HAD TIO EST ATT REA STO ATI EAR GHT HIN HIM ONT RES ONE RIN EVE OUT SAN EDA TIN NDT NGT OME HEM BUT MAN RTH HEC OUN ECO OUL TED HOU HEW DIN TAN HEA ERA ESA DTO ATH HED HEN THO NDE AST ULD RED EDI NTO EOF ATE AVE AID RAN ANT CON ILL TOT ARE ORE IST MEN STA WER DER ONS UND OUR INC SOF ETO SAI IGH NDS SIN AIN EEN ORT HAN COU WHI UGH COM OUS FRO SHA HAV NOW OVE WHE NTE NDI PRI RET EAS PER ROM EAT STI SEL ELL DON ASS STE ART BLE TOR HEL IVE SON REN ENC IDE OSE ASH STR SHO KIN NAT ACE OWN IND INS INE OLD CHA ITS TON TEN END CES USE LES PRE LET`.split(' ')}
};
function normalize(s){return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase()}
function lettersOnly(s){return normalize(s).replace(/[^A-Z]/g,'')}
function randKey(){let a=ALPHA.split('');for(let i=25;i>0;i--){let j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a.join('')}
function freqKey(cipher,lang){const n=Array(26).fill(0);for(const c of cipher)n[c.charCodeAt(0)-65]++;const rank=a=>a.map((v,i)=>[i,v]).sort((x,y)=>y[1]-x[1]).map(x=>x[0]);const c=rank(n),f=rank(FREQUENCIES[lang]||FREQUENCIES.fr),m=Array(26);c.forEach((x,i)=>m[x]=f[i]);return m}
function transform(text,map){const out=[];for(const ch of text){const parts=ch.normalize('NFD'),base=parts[0].toUpperCase();if(base.length===1&&base>='A'&&base<='Z'){const letter=map[base.charCodeAt(0)-65],mapped=ch===ch.toLowerCase()?letter.toLowerCase():letter;out.push((mapped+parts.slice(1)).normalize('NFC'))}else out.push(ch)}return out.join('')}
function encrypt(text,key){return transform(text,Array.from(key))}
function preview(text){const all=String(text),lines=all.split(/\r?\n/).slice(0,3).map(line=>line.length>180?line.slice(0,180)+'...':line);return lines.join('\n')+(all.split(/\r?\n/).length>3?'\n...':'')}
function ngramProbabilities(lang){const src=NGRAMS[lang]||NGRAMS.fr;function make(list,n){const weights=list.map((_,i)=>1/((i+1)**.82)),sum=weights.reduce((a,b)=>a+b,0),out=Object.create(null);list.forEach((g,i)=>{out[g]=(out[g]||0)+weights[i]/sum});for(const g in out)out[g]=Math.log(out[g]);return {out,floor:Math.log(.0000002/sum),n}}return [make(src.bi,2),make(src.tri,3)]}
// Counts are made once; only observed n-grams are scored on each key trial.
function makeCounts(cipherText,cap=Infinity){let s='';for(const ch of cipherText){const c=ch.normalize('NFD')[0].toUpperCase();if(c>='A'&&c<='Z'){s+=c;if(s.length>=cap)break}}const bi=new Map(),tri=new Map();for(let i=0;i<s.length;i++){const a=s.charCodeAt(i)-65;if(i+1<s.length){const b=s.charCodeAt(i+1)-65,k=a*26+b;bi.set(k,(bi.get(k)||0)+1)}if(i+2<s.length){const b=s.charCodeAt(i+1)-65,c=s.charCodeAt(i+2)-65,k=a*676+b*26+c;tri.set(k,(tri.get(k)||0)+1)}}return {bi:[...bi],tri:[...tri],length:s.length,sample:s,bigramCount:[...bi.values()].reduce((a,b)=>a+b,0),trigramCount:[...tri.values()].reduce((a,b)=>a+b,0)}}
function scoreMap(map,counts,models){let total=0,den=0;for(let z=0;z<2;z++){const entries=z?counts.tri:counts.bi,model=models[z],base=z?676:26,n=model.n;let sum=0,num=0;for(const [code,count] of entries){let x=code,letters=new Array(n);for(let p=n-1;p>=0;p--){const ix=x%26;x=(x/26)|0;letters[p]=map[ix]}const gram=letters.map(i=>ALPHA[i]).join('');sum+=(model.out[gram]??model.floor)*count;num+=count}if(num){const w=z?1.35:.65;total+=w*sum/num;den+=w}}return den?total/den:-Infinity}
function decodeLetters(text,map){return transform(text,Array.from(map,i=>ALPHA[i]))}
function runSearch(cipherText,lang,opts={}){const counts=makeCounts(cipherText,opts.cap||Infinity),models=ngramProbabilities(lang);let current=freqKey(counts.sample,lang),cs=scoreMap(current,counts,models),best=current.slice(),bs=cs;const limit=opts.iterations||50000,start=Date.now();for(let it=0;it<limit;it++){const i=Math.random()*26|0;let j=Math.random()*25|0;if(j>=i)j++;[current[i],current[j]]=[current[j],current[i]];const ns=scoreMap(current,counts,models),progress=it/limit,temp=.11*(1-progress)+.003;if(ns>cs||Math.random()<Math.exp((ns-cs)/temp))cs=ns;else [current[i],current[j]]=[current[j],current[i]];if(cs>bs){bs=cs;best=current.slice()}}return {map:best,score:bs,iterations:limit,ms:Date.now()-start,counts}}
let loadToken=0,timer=null,stopped=false,trueKey=randKey();
function estimatedKey(map){const estimated=Array(26);map.forEach((plain,cipher)=>estimated[plain]=ALPHA[cipher]);return estimated.join('')}
function keyAccuracy(estimated,key){let matches=0;for(let i=0;i<26;i++)if(estimated[i]===key[i])matches++;return matches/26}
function paintKey(map,key){return 'Alphabet clair : '+ALPHA+'\nCle utilisee : '+key+'\nCle estimee : '+estimatedKey(map)}
function setPreview(cipher,map){const sample=cipher.split(/\r?\n/).slice(0,3).map(line=>line.slice(0,180)).join('\n');$('decrypted').value=preview(decodeLetters(sample,map))||'(vide)'}
function showLive(cipher,map,trueKey,score,it,limit,improvements,start,lastSwap){
  $('progress').textContent=Math.round(100*it/limit)+' %';
  $('accuracy').textContent=(keyAccuracy(estimatedKey(map),trueKey)*100).toFixed(1)+' %';
  $('searchStatus').textContent='Progression '+Math.round(100*it/limit)+' %';
  $('bestScore').textContent=Number.isFinite(score)?score.toFixed(3):'-';
  $('iterationCount').textContent=it.toLocaleString('fr-FR')+' / '+limit.toLocaleString('fr-FR');
  $('improvementCount').textContent=improvements.toLocaleString('fr-FR');
  $('elapsedTime').textContent=((Date.now()-start)/1000).toFixed(1)+' s';
  $('lastSwap').textContent=lastSwap||'-';
  $('keyMap').value=paintKey(map,trueKey);
  setPreview(cipher,map);
}
function stop(){stopped=true;if(timer!==null)clearTimeout(timer);timer=null;$('searchStart').disabled=false;$('searchStop').disabled=true}
function begin(){
  stop();stopped=false;
  const raw=$('source').value,lang=$('language').value;
  if(!lettersOnly(raw)){ $('searchStatus').textContent='Ajoutez un texte avant de lancer la recherche.'; return; }
  const key=trueKey,cipher=encrypt(raw,key),counts=makeCounts(cipher),models=ngramProbabilities(lang);
  let current=freqKey(counts.sample,lang),currentScore=scoreMap(current,counts,models),best=current.slice(),bestScore=currentScore,it=0,improvements=0,lastSwap='-';
  const limit=30000,chunk=240,start=Date.now();
  $('ciphertext').value=cipher;$('searchStart').disabled=true;$('searchStop').disabled=false;
  $('totalGrams').textContent=(counts.bigramCount+counts.trigramCount).toLocaleString('fr-FR');
  const tick=()=>{
    if(stopped)return;
    const end=Math.min(limit,it+chunk);
    for(;it<end;it++){
      const a=Math.random()*26|0;let b=Math.random()*25|0;if(b>=a)b++;
      [current[a],current[b]]=[current[b],current[a]];
      const next=scoreMap(current,counts,models),temp=.11*(1-it/limit)+.003;
      const accepted=next>currentScore||Math.random()<Math.exp((next-currentScore)/temp);
      if(accepted)currentScore=next;else[current[a],current[b]]=[current[b],current[a]];
      lastSwap=ALPHA[a]+'/'+ALPHA[b]+' '+(accepted?'acceptee':'rejetee');
      if(currentScore>bestScore){bestScore=currentScore;best=current.slice();improvements++}
    }
    showLive(cipher,best,key,bestScore,it,limit,improvements,start,lastSwap);
    if(it<limit)timer=setTimeout(tick,0);
    else{stop();$('progress').textContent='100 %';$('searchStatus').textContent='Terminee, 100 %';$('elapsedTime').textContent=((Date.now()-start)/1000).toFixed(1)+' s';}
  };
  $('searchStatus').textContent='Progression 0 %';$('progress').textContent='0 %';tick();
}
function load(language){stop();if(language===$('language').value)resetResults();const token=++loadToken;fetch(language==='en'?'texte-en.txt':'texte-fr.txt').then(r=>{if(!r.ok)throw Error();return r.text()}).then(t=>{if(token!==loadToken)return;trueKey=randKey();$('source').value=t;$('loadStatus').hidden=true;$('ciphertext').value=encrypt(t,trueKey);resetResults();}).catch(()=>{if(token!==loadToken)return;$('source').value='';$('loadStatus').textContent='Fichier non charge. Servez le dossier via python3 -m http.server.';$('loadStatus').hidden=false})}
function resetResults(){$('decrypted').value='';$('keyMap').value='';$('searchStatus').textContent='Pret';$('progress').textContent='0 %';$('accuracy').textContent='-';$('bestScore').textContent='-';$('iterationCount').textContent='0';$('improvementCount').textContent='0';$('elapsedTime').textContent='0.0 s';$('lastSwap').textContent='-';$('totalGrams').textContent='0'}
function refreshSource(){stop();loadToken++;$('textSource').value='free';$('loadStatus').hidden=true;$('ciphertext').value=encrypt($('source').value,trueKey);resetResults();}
if(typeof document!=='undefined'){$('source').addEventListener('input',refreshSource);$('textSource').addEventListener('change',()=>{if($('textSource').value!=='free')load($('textSource').value)});$('language').addEventListener('change',()=>{stop();if($('textSource').value==='free')resetResults();});$('searchStart').addEventListener('click',begin);$('searchStop').addEventListener('click',()=>{stop();$('searchStatus').textContent='Recherche arretee';});load('fr')}
if(typeof module!=='undefined')module.exports={ALPHA,NGRAMS,FREQUENCIES,normalize,lettersOnly,encrypt,preview,ngramProbabilities,makeCounts,scoreMap,decodeLetters,runSearch,freqKey,estimatedKey,keyAccuracy,paintKey};
