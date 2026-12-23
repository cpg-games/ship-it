// ===== Ship It v32: sprint up to 5 tiles that are all the same colour OR all the same ★, scored Points × Synergy (engine, no DOM) =====
// Points = the stars on the sprint (1 ★ = 1 chip). Synergy = the mix of colours (2 the same ×4 … all 5 different ×20).
// On release: tiles that were already ★5 ship off the board; the other stars add up and pop a new ★5 every 5, the leftover stays where you let go.

const KINDS={code:{n:'Code',i:'💻',c:'#00e5ff'},design:{n:'Design',i:'📐',c:'#39ff14'},art:{n:'Art',i:'🎨',c:'#ff2a6d'},anim:{n:'Animation',i:'🏃',c:'#b967ff'},sound:{n:'Sound',i:'🔊',c:'#ffd319'}};
const KLIST=Object.keys(KINDS);const KL={c:'code',d:'design',a:'art',n:'anim',s:'sound'};const LET={code:'c',design:'d',art:'a',anim:'n',sound:'s'};
const QUAL=['','Draft','WIP','Solid','Polished','Final','Remastered','Definitive','Legendary','Mythic'];let MAXLV=5;
/* v44 Backlog = your deck. Tile types are our card enhancements */
const TTYPE={polish:{i:'✨',n:'Gold-Plated',d:'Its ★ count double toward a ★5'},crunch:{i:'💥',n:'Crunch',d:'Clears 🐛🔥🕵️🧱 and cracks in the 8 cells around it'},funded:{i:'💰',n:'Funded',d:'+💰1'},wild:{i:'🃏',n:'Wildcard',d:'Links to any tile and counts as any colour'}};
const tname=c=>`${QUAL[c.lv]} ${KINDS[c.k].n}`;const ticon=c=>KINDS[c.k].i;const TVAL=[0,10,25,50,100,200];const tval=lv=>TVAL[lv];
const BLOCK={hole:{n:'Broken cell',i:'🚧',txt:'The floor gave way: nothing goes here and sprints can\'t cross it. Tiles stack on top of it.'},bug:{n:'Bug',i:'🐛',txt:'Blocks sprints and spreads; end a sprint next to it to squash it.'},burn:{n:'Burnout',i:'🔥',txt:'Blocks sprints, spreads each sprint, and burns out after 3.'}};
/* v40 stage hazards: one new kind per stage, Into the Breach style */
const HAZ={bug:{st:1,i:'🐛',n:'Bugs'},hack:{st:2,i:'🕵️',n:'Hackers'},silo:{st:3,i:'🔒',n:'Silos'},crack:{st:3,i:'⚠️',n:'Cracked floor'},fire:{st:4,i:'🔥',n:'Burnout fires'},freeze:{st:3,i:'❄️',n:'Feature Freeze'}};
// combos: the mix of disciplines inside a burst (a burst = the tiles that fed one ★5, or the leftover)
// combos have no names: they read as the pattern you shipped
// Balatro-style hands: base Points + base Synergy. Tiles add their ★ as Points on top.
// every mix of colours a sprint of 2–5 tiles can make (17 hands). Mixed hands need the same ★.
// Synergy mostly follows how many colours you bring together; 5 different is the jackpot.
const COMBOS=[
  {k:'solo',p:'1',n:'1 tile',i:'·',c:0,m:1,d:''},
  {k:'collab',p:'2',n:'2 the same',i:'📦',c:10,m:2,d:'🎨🎨'},
  {k:'duo',p:'11',n:'2 different',i:'📦',c:5,m:2,d:'💻 🎨'},
  {k:'squad',p:'3',n:'3 the same',i:'📦',c:20,m:2,d:'🎨🎨🎨'},
  {k:'p21',p:'21',n:'2 + 1',i:'📦',c:10,m:2,d:'🎨🎨 🔊'},
  {k:'trio',p:'111',n:'3 different',i:'📦',c:10,m:3,d:'💻 🎨 🔊'},
  {k:'lead',p:'4',n:'4 the same',i:'📦',c:30,m:3,d:'🎨🎨🎨🎨'},
  {k:'p31',p:'31',n:'3 + 1',i:'📦',c:15,m:3,d:'🎨🎨🎨 🔊'},
  {k:'two',p:'22',n:'2 + 2',i:'📦',c:15,m:3,d:'🎨🎨 🔊🔊'},
  {k:'p211',p:'211',n:'2 + 1 + 1',i:'📦',c:10,m:3,d:'🎨🎨 🔊 💻'},
  {k:'core',p:'1111',n:'4 different',i:'📦',c:15,m:5,d:'💻 📐 🎨 🔊'},
  {k:'dept',p:'5',n:'5 the same',i:'📦',c:40,m:4,d:'🎨🎨🎨🎨🎨'},
  {k:'p41',p:'41',n:'4 + 1',i:'📦',c:25,m:4,d:'🎨🎨🎨🎨 🔊'},
  {k:'crew',p:'32',n:'3 + 2',i:'📦',c:20,m:4,d:'🎨🎨🎨 🔊🔊'},
  {k:'p311',p:'311',n:'3 + 1 + 1',i:'📦',c:15,m:4,d:'🎨🎨🎨 🔊 💻'},
  {k:'p221',p:'221',n:'2 + 2 + 1',i:'📦',c:10,m:5,d:'🎨🎨 🔊🔊 💻'},
  {k:'p2111',p:'2111',n:'2 + 1 + 1 + 1',i:'📦',c:10,m:5,d:'🎨🎨 🔊 💻 📐'},
  {k:'all',p:'11111',n:'5 different',i:'📦',c:25,m:8,d:'💻 📐 🎨 🏃 🔊'},
  /* secret: stars in a row (★1→★2→★3…) in any colours */
  {k:'ladder3',p:'L3',n:'Ladder',i:'🪜',c:25,m:4,d:'★1 ★2 ★3',secret:1},
  {k:'ladder4',p:'L4',n:'Tall Ladder',i:'🪜',c:40,m:6,d:'★1 ★2 ★3 ★4',secret:1},
  {k:'ladder5',p:'L5',n:'Stairway to Gold',i:'🪜',c:60,m:10,d:'★1 ★2 ★3 ★4 ★5',secret:1}];
const patchPts=ck=>Math.max(5,5*Math.round(CMB[ck].c/10)),patchSyn=ck=>CMB[ck].m>=4?2:1;
const CMB=Object.fromEntries(COMBOS.map(c=>[c.k,c]));
const SIGS={
  cd:{n:'Mechanic',i:'⚙️',start:1},ca:{n:'Shader',i:'🖥️'},cn:{n:'Rig',i:'🦴'},cs:{n:'Audio Engine',i:'🎚️'},da:{n:'Concept Art',i:'🖼️'},dn:{n:'Moveset',i:'🤸'},ds:{n:'Game Feel',i:'🎛️'},an:{n:'Animated Model',i:'🕺'},as:{n:'Ambience',i:'🌲'},ns:{n:'Hit Reaction',i:'💥'},
  ans:{n:'Character',i:'🧍',start:1},cda:{n:'Level',i:'🗺️',start:1},cdn:{n:'Player Controls',i:'🎮'},can:{n:'VFX',i:'✨'},cas:{n:'UI',i:'🖱️'},cns:{n:'Enemy',i:'👾'},cds:{n:'Rhythm System',i:'🥁'},dan:{n:'Animatic',i:'📽️'},das:{n:'Biome',i:'🏞️'},dns:{n:'Combat',i:'⚔️'},
  cdan:{n:'Boss Fight',i:'👹',start:1},dans:{n:'Cutscene',i:'🎭'},cdns:{n:'Gameplay Loop',i:'🔁'},cans:{n:'Trailer',i:'🎞️'},cdas:{n:'Hub World',i:'🏙️'},
  cdans:{n:'Cinematic',i:'🎬',start:1}};
const KORDER='cdans';const sigKey=kinds=>[...new Set(kinds)].map(k=>LET[k]).sort((a,b)=>KORDER.indexOf(a)-KORDER.indexOf(b)).join('');
const X=(a,b,L)=>L?b:a;
// Features: +Points, +Synergy, ×Synergy (Balatro's three levers), plus rule-benders
const FEAT={
  remaster:{n:'Remaster',i:'💿',t:'legendary',f:L=>({d:`Stars go up to ★${5+X(2,3,L)}: bigger tiles, bigger ships (fuse pops at that size too)`,capUp:X(2,3,L)})},
  /* v43 late scaling: Features that grow over the run (like Balatro's scaling Jokers) */
  liveservice:{n:'Live Service',i:'📈',t:'rare',grow:1,f:L=>({d:`Gains +${X(1,2,L)} Synergy after every sprint, for the rest of the run`,grow:{on:'sprint',per:X(1,2,L),kind:'syn'}})},
  fanbase:{n:'Fanbase',i:'👥',t:'legendary',grow:1,f:L=>({d:`Gains ×${X(0.1,0.15,L)} Synergy for every ★5 you ship (starts at ×1)`,grow:{on:'ship5',per:X(0.1,0.15,L),kind:'x'}})},
  refactor:{n:'Refactor Streak',i:'⚙️',t:'rare',grow:1,f:L=>({d:`Gains +${X(3,5,L)} Synergy for each sprint in a row that isn't 5 different or 5 the same. Playing one resets it`,grow:{on:'streak',per:X(3,5,L),kind:'syn'}})},
  patchnotes:{n:'Patch Notes',i:'🗒️',t:'rare',f:L=>({d:`×${X(0.25,0.4,L)} Synergy for every Patch level bought this run`,patchX:X(0.25,0.4,L)})},
  franchise:{n:'Franchise',i:'🏰',t:'legendary',f:L=>({d:`×${X(0.5,0.75,L)} Synergy for every boss beaten this run`,bossX:X(0.5,0.75,L)})},
  seconddraft:{n:'Second Draft',i:'✏️',t:'common',f:L=>({d:`+${X(3,5,L)} Synergy for every ★2 tile in the sprint`,lvMult:{2:X(3,5,L)}})},
  ruleofthirds:{n:'Rule of Thirds',i:'🎯',t:'rare',f:L=>({d:`★3 tiles score ×${X(3,4,L)} Points`,lvChipX:{3:X(3,4,L)}})},
  ninetypct:{n:'90% Done',i:'⏳',t:'common',f:L=>({d:`+${X(10,18,L)} Points for every ★4 tile in the sprint`,lvChips:{4:X(10,18,L)}})},
  midcore:{n:'Mid-Core Audience',i:'🥪',t:'rare',f:L=>({d:`×${X(2,2.5,L)} Synergy if every tile is ★2–★4`,midX:X(2,2.5,L)})},
  pairprog:{n:'Pair Programming',i:'👯',t:'common',f:L=>({d:`+${X(5,9,L)} Synergy on combos with a pair (2 the same, 2+1, 2+2…)`,pairMult:X(5,9,L)})},
  smallteam:{n:'Small Team',i:'🧑‍🤝‍🧑',t:'rare',f:L=>({d:`×${X(2,2.5,L)} Synergy on 3-tile sprints`,threeX:X(2,2.5,L)})},
  twofer:{n:'Two for One',i:'✌️',t:'common',f:L=>({d:`+${X(20,35,L)} Points on 2 + 2 and 2 + 2 + 1`,ckChips:{two:X(20,35,L),p221:X(20,35,L)}})},
  trilogy:{n:'Trilogy',i:'🎞️',t:'rare',f:L=>({d:`×${X(2,2.5,L)} Synergy on 3 the same, 3+1, 3+2, 3+1+1`,comboX:{squad:X(2,2.5,L),p31:X(2,2.5,L),crew:X(2,2.5,L),p311:X(2,2.5,L)}})},
  pizza:{n:'Free Pizza',i:'🍕',t:'common',f:L=>({d:`+${X(1,2,L)} 🚀 sprint per milestone. It's just pizza.`,wires:X(1,2,L)})},
  standup:{n:'Daily Standup',i:'🧍',t:'common',f:L=>({d:`+${X(5,10,L)} Points on every sprint`,chips:X(5,10,L)})},
  copypaste:{n:'Copy-Paste from Forums',i:'📋',t:'common',f:L=>({d:`+${X(4,7,L)} Synergy if the sprint has 💻 Code`,kmult:{code:X(4,7,L)}})},
  designdoc:{n:'Design Doc Nobody Reads',i:'📚',t:'common',f:L=>({d:`+${X(4,7,L)} Synergy if the sprint has 📐 Design`,kmult:{design:X(4,7,L)}})},
  lensflare:{n:'Lens Flare',i:'🌟',t:'common',f:L=>({d:`+${X(4,7,L)} Synergy if the sprint has 🎨 Art`,kmult:{art:X(4,7,L)}})},
  mocap:{n:'Mocap Suit',i:'🩱',t:'common',f:L=>({d:`+${X(4,7,L)} Synergy if the sprint has 🏃 Animation`,kmult:{anim:X(4,7,L)}})},
  wilhelm:{n:'Wilhelm Scream',i:'😱',t:'common',f:L=>({d:`+${X(4,7,L)} Synergy if the sprint has 🔊 Sound`,kmult:{sound:X(4,7,L)}})},
  pressx:{n:'Press X to Win',i:'🎮',t:'common',f:L=>({d:`+${X(10,20,L)} Synergy on your first sprint of each milestone`,firstMult:X(10,20,L)})},
  earlyaccess:{n:'Early Access',i:'🚧',t:'common',f:L=>({d:`+${X(4,7,L)} Synergy on sprints of 2–3 tiles`,smallMult:X(4,7,L)})},
  placeholder:{n:'Placeholder Art',i:'🟪',t:'common',f:L=>({d:`+${X(6,9,L)} Points for every 🎨 tile in the sprint`,kChips:{art:X(6,9,L)}})},
  openoffice:{n:'Open Office',i:'🏢',t:'common',f:L=>({d:`+💰${X(1,2,L)} for every sprint with 3+ ★5s`,cash3:X(1,2,L)})},
  coyote:{n:'Coyote Time',i:'🐺',t:'common',f:L=>({d:`+${X(1,2,L)} 🔄 Reorg per milestone`,reorg:X(1,2,L)})},
  doublejump:{n:'Hotfix',i:'🩹',t:'common',f:L=>({d:`+${X(12,25,L)} Points on sprints that don't ship a ★5`,tight:X(12,25,L)})},
  kanban:{n:'Kanban Board',i:'🗂️',t:'rare',f:L=>({d:`+${X(3,5,L)} Points for every cell under 8 the sprint covers (short = more)`,short:X(3,5,L)})},
  overflow:{n:'Overflow',i:'🫗',t:'common',f:L=>({d:`+${X(8,12,L)} Points for every leftover ★ that didn't make a ★5`,restChips:X(8,12,L)})},
  horsearmor:{n:'Horse Armor DLC',i:'🐴',t:'common',risky:1,f:L=>({d:`+💰${X(6,9,L)} per milestone, but ×0.8 Synergy (players are mad)`,cash:X(6,9,L),xmult:0.8})},
  churn:{n:'Churn',i:'🚪',t:'common',risky:1,f:L=>({d:`+${X(2,3,L)} 🚀 sprints, but each milestone starts with 2 extra 🐛`,wires:X(2,3,L),bugs:2})},
  sequel:{n:'Sequel',i:'📼',t:'rare',f:L=>({d:`×${X(1.5,2.5,L)} Synergy on sprints that pop a new ★5`,popX:X(1.5,2.5,L)})},
  chain:{n:'Chain Reaction',i:'🧨',t:'rare',f:L=>({d:`+${X(4,7,L)} Synergy for every 💥 in the sprint`,popMult:X(4,7,L)})},
  fireworks:{n:'Fireworks',i:'🎆',t:'rare',f:L=>({d:`×${X(2.5,3,L)} Synergy on sprints that pop 3+ 💥`,fireworks:X(2.5,3,L)})},
  release:{n:'Release Train',i:'🚆',t:'rare',f:L=>({d:`+${X(5,10,L)} Points for every ★5 already on the sprint`,shipChips:X(5,10,L)})},
  charartist:{n:'Character Artist',i:'🧑‍🎨',t:'rare',f:L=>({d:`×${X(1.5,2.5,L)} Synergy when you ship exactly 🎨🏃🔊 or 🎨🏃`,sigX:{ans:X(1.5,2.5,L),an:X(1.5,2.5,L)}})},
  leveldesigner:{n:'Level Designer',i:'🧭',t:'rare',f:L=>({d:`×${X(1.5,2.5,L)} Synergy when you ship exactly 💻📐🎨 or 📐🎨🔊`,sigX:{cda:X(1.5,2.5,L),das:X(1.5,2.5,L)}})},
  signature:{n:'Signature Style',i:'🖋️',t:'rare',f:L=>({d:`+${X(8,12,L)} Synergy when a ship mixes 3+ disciplines`,mix3:X(8,12,L)})},
  crosstrain:{n:'Big Team',i:'👥',t:'rare',f:L=>({d:`Sprints can hold ${X(6,7,L)} tiles (the Synergy still reads the mix)`,size:X(1,2,L)})},
  techdebt:{n:'Tech Debt',i:'💳',t:'rare',risky:1,f:L=>({d:`×${X(1.5,2.5,L)} Synergy, but every 2nd sprint drops a 🐛`,xmult:X(1.5,2.5,L),debt:2})},
  crunch:{n:'Crunch Time',i:'☕',t:'rare',risky:1,f:L=>({d:`×${X(2,2.5,L)} Synergy, but every sprint adds a 🔥 Burnout`,xmult:X(2,2.5,L),burn:1})},
  burnout:{n:'Burnout',i:'🫠',t:'rare',risky:1,f:L=>({d:`×${X(3,4.5,L)} Synergy on your first 2 sprints, ×0.75 after`,early:X(3,4.5,L)})},
  scope:{n:'Scope Creep',i:'🐙',t:'rare',risky:1,f:L=>({d:`×${X(2,2.5,L)} Synergy, but 1 fewer 🚀 sprint`,xmult:X(2,2.5,L),wires:-1})},
  bullettime:{n:'Bullet Time',i:'⏱️',t:'rare',f:L=>({d:`×${X(2.5,3.5,L)} Synergy on your last sprint`,last:X(2.5,3.5,L)})},
  lootbox:{n:'Loot Boxes',i:'🎁',t:'rare',f:L=>({d:`Each sprint rolls ×1 to ×${X(3,4.5,L)} Synergy`,loot:X(3,4.5,L)})},
  assetstore:{n:'Asset Store',i:'🛒',t:'rare',f:L=>({d:`+${X(2,3,L)} Points for every tile on the sprint`,tileChips:X(2,3,L)})},
  dlc:{n:'Day-One DLC',i:'💿',t:'rare',f:L=>({d:`+${X(1,2,L)} Feature slot`,slot:X(1,2,L)})},
  cutcontent:{n:'Cut Content',i:'✂️',t:'legendary',f:L=>({d:`Shipping 4 different counts as all 5 different (×8)${X('',' (+5 Synergy)',L)}`,cut:1,mult:L?5:0})},
  raytracing:{n:'Ray Tracing',i:'🌈',t:'legendary',f:L=>({d:`×${X(2.5,3.5,L)} Synergy when you ship 4 or 5 the same, or all 5 different`,comboX:{all:X(2.5,3.5,L),lead:X(2.5,3.5,L),dept:X(2.5,3.5,L)}})},
  herodev:{n:'10x Developer',i:'🦸',t:'legendary',f:L=>({d:`×${X(1.5,2.5,L)} Synergy on sprints with 3+ ★5s`,shipX:X(1.5,2.5,L)})},
  notabug:{n:"It's a Feature, Not a Bug",i:'🐞',t:'legendary',f:L=>({d:`Squashing a 🐛 gives that sprint ×${X(2.5,3.5,L)} Synergy`,squash:X(2.5,3.5,L)})}};
const TIERC={common:'#8a8fb8',rare:'#00e5ff',legendary:'#ffd319'};
const perk=(id,lv)=>FEAT[id].f(lv>1);
// what kind of power a Feature is, for the slot badge
function featTag(id){const p=perk(id,1);if(p.grow)return [p.grow.kind==='x'?'×Synergy':'+Synergy',p.grow.kind==='x'?'tx':'tm'];if(p.patchX||p.bossX)return ['×Synergy','tx'];if(p.chips||p.tileChips||p.shipChips||p.tight||p.short||p.lvChips||p.lvChipX||p.ckChips)return ['+Points','tc'];if(p.xmult||p.last||p.early||p.popX||p.fireworks||p.shipX||p.comboX||p.sigX||p.loot||p.squash||p.midX||p.threeX)return ['×Synergy','tx'];if(p.kmult||p.firstMult||p.smallMult||p.popMult||p.mult||p.mix3||p.lvMult||p.pairMult)return ['+Synergy','tm'];if(p.cash||p.cash3)return ['💰','tcash'];return ['Rule','tr']}
const DIRECTORS={
  tech:{t:['Programmer','Tech Lead','Technical Director','CTO'],n:['Programmer','Tech Lead','Technical Director','CTO'][0],i:'🧠',skill:'Refactor',d:'Tap a tile: +1 ★'},
  art:{t:['Artist','Lead Artist','Art Director','Chief Creative Officer'],n:['Artist','Lead Artist','Art Director','Chief Creative Officer'][0],i:'👩‍🎨',skill:'Paint Over',d:'Tap a tile: it becomes 🎨 Art'},
  sound:{t:['Sound Designer','Audio Lead','Audio Director','Head of Audio'],n:['Sound Designer','Audio Lead','Audio Director','Head of Audio'][0],i:'🎧',skill:'Remix',d:'Tap a tile: it becomes 🔊 Sound'},
  anim:{t:['Animator','Lead Animator','Animation Director','Head of Animation'],n:['Animator','Lead Animator','Animation Director','Head of Animation'][0],i:'🕺',skill:'Retarget',d:'Tap a tile: it becomes 🏃 Animation'},
  design:{t:['Game Designer','Lead Designer','Creative Director','Game Director'],n:['Game Designer','Lead Designer','Creative Director','Game Director'][0],i:'🧑‍🔬',skill:'Clone',d:'Tap a tile: it copies itself onto the tile above it'},
  producer:{t:['Associate Producer','Producer','Executive Producer','Studio Head'],n:['Associate Producer','Producer','Executive Producer','Studio Head'][0],i:'🧑‍💼',skill:'Triage',d:'Tap a 🐛, 🔥 or 🚧 to clear it (Lv 2+: clears every one of that kind)'},
  code:{t:['Gameplay Programmer','Gameplay Lead','Engineering Director','VP Engineering'],n:['Gameplay Programmer','Gameplay Lead','Engineering Director','VP Engineering'][0],i:'👩‍💻',skill:'Port',d:'Tap a tile: it becomes 💻 Code'}};
const dirTitle=(k,lv)=>DIRECTORS[k].t[Math.max(0,Math.min(4,lv||1)-1)];
const CONTRACTS={
  bugbash:{n:'Bug Bash',i:'🧹',d:'Remove every 🐛 and 🔥',cost:3},
  overtime:{n:'Overtime',i:'⏰',d:'+1 🚀 sprint this milestone',cost:5},
  outsource:{n:'Outsource',i:'📦',d:'3 random tiles become your most common discipline',cost:3},
  marketing:{n:'Marketing Push',i:'📈',d:'Your next sprint ×3',cost:4},
  reorgc:{n:'Reorg',i:'🔀',d:'+2 🔄 Reorgs this milestone',cost:2}};
const RULES={
  noSmall:{t:'2-tile sprints score 0',noSmall:1},
  maxLen6:{t:'Sprints are 4 tiles max',maxLen:4},
  noRepeat:{t:'The same combo twice in a row scores 0',noRepeat:1},
  halfCode:{t:'💻 Code gives no Points',half:'code'},
  burn4:{t:'Starts with 4 🔥 Burnout',burnStart:4},
  minusWire:{t:'1 fewer 🚀 sprint',wires:-1},
  bugEach:{t:'A 🐛 drops in after every sprint',bugEvery:1},
  lockFirst:{t:'Your first Feature is switched off',lockFirst:1},
  bugs6:{t:'Starts with 6 🐛',bugs:6},
  halfShip:{t:'📦 Shipping ★5s scores half',halfShip:1},
  demolish:{t:'🚧 Every 2nd sprint breaks a random cell for good',demolish:2},
  halfArt:{t:'🎨 Art gives no Points',half:'art'},
  noAll:{t:'5 different scores ×0.5',noAllHalf:1},
  allX2:{t:'Shipping all 5 different is ×2 Synergy',allX2:1},
  noBig5:{t:'5 different and 5 the same score 0',zero:['all','dept']},
  onlyMid:{t:'Only ★2–★4 tiles score Points',midOnly:1},
  bigHalf:{t:'5-tile sprints score ×0.5',bigHalf:1},
  bugEach2:{t:'A 🐛 drops in every 2 sprints',bugEvery:2}};
const PUBLISHERS={
  self:{n:'Self-Published',i:'🏠',genre:'Your first game',w:{code:1,design:1,art:1,anim:1,sound:1},boost:null,boss:{n:'The Streamer',i:'🎥',rules:['noSmall','bigHalf']},dir:'producer'},
  pixel:{n:'Pixel Punk Games',i:'🕹️',genre:'Retro platformers',w:{code:3,design:2,art:3,anim:1,sound:1},boost:{collab:3},boss:{n:'Retro Reviewer',i:'👾',rules:['maxLen6','noRepeat']},dir:'art'},
  cozy:{n:'Cozy Co.',i:'🧸',genre:'Cozy farming sims',w:{code:1,design:1,art:3,anim:2,sound:3},boost:{squad:3},boss:{n:'Vibe Checker',i:'🍵',rules:['onlyMid','burn4']},dir:'sound'},
  bullet:{n:'Bulletstorm Inc.',i:'🔫',genre:'Shooters',w:{code:3,design:1,art:1,anim:2,sound:3},boost:{two:3},bugEvery:3,boss:{n:'Crunch Deadline',i:'📅',rules:['minusWire','bugEach']},dir:'tech'},
  dragon:{n:'Dragon Tome',i:'🐉',genre:'Fantasy RPGs',w:{code:1,design:3,art:2,anim:2,sound:1},boost:{crew:4},boss:{n:'Lore Keeper',i:'📜',rules:['lockFirst','maxLen6']},dir:'design'},
  tapdollar:{n:'Tapdollar Mobile',i:'📱',genre:'Free-to-play mobile',w:{code:2,design:2,art:2,anim:2,sound:2},boost:{p21:3},bugEvery:4,boss:{n:'Monetization Lead',i:'💸',rules:['halfShip','noRepeat']},dir:'producer'},
  prestige:{n:'Prestige Pictures',i:'🎬',genre:'Cinematic action',w:{code:1,design:1,art:2,anim:3,sound:3},boost:{all:5},boss:{n:'Film Critic',i:'🎞️',rules:['noBig5','noRepeat']},dir:'anim'},
  pivot:{n:'Synergy Holdings',i:'🌀',genre:'whatever is trending this quarter',w:{code:2,design:2,art:2,anim:2,sound:2},boost:null,boss:{n:'Chief Pivot Officer',i:'🌀',rules:['noRepeat'],pivot:1},dir:null},
  mega:{n:'MegaCorp Interactive',i:'🏢',genre:'AAAA live-service everything',w:{code:2,design:2,art:2,anim:2,sound:2},boost:null,bugEvery:3,boss:{n:'Critic-in-Chief',i:'🧐',rules:['demolish','noRepeat','noSmall','bugEach2']},dir:null}};
const STAR_CAP=[1,2,3,4,5]; // highest ★ that drops in, per stage (Solo → AAAA)

// ================= a milestone (or a Studio puzzle / lesson) =================
let MNID=1;const EMPTY_MAX=3;
function mrnd(M){M.seed=(Math.imul(M.seed,1103515245)+12345)>>>0;return M.seed/4294967296}
const mpick=(M,a)=>a[Math.floor(mrnd(M)*a.length)];
function wpick(M,w){const ks=KLIST.filter(k=>w[k]>0),tot=ks.reduce((a,k)=>a+w[k],0);let r=mrnd(M)*tot;for(const k of ks){r-=w[k];if(r<=0)return k}return ks[0]}
const idx=(M,x,y)=>y*M.W+x;const at=(M,x,y)=>x>=0&&y>=0&&x<M.W&&y<M.H?M.cells[idx(M,x,y)]:undefined;
const isTile=c=>c&&KINDS[c.k];
function newMilestone(o){MAXLV=5+(o.capUp||0);const M={W:o.W||6,H:o.H||7,seed:(o.seed>>>0)||7,cells:[],backlog:o.backlog||null,bag:null,stairs:o.stairs!==false,feats:(o.feats||[]).map(f=>({...f})),frozen:new Set(o.frozen||[]),hire:o.hire||{},pub:PUBLISHERS[o.pub||'self'],boss:!!o.boss,
    name:o.name||'Milestone',mode:o.mode||'ms',score:0,used:0,done:false,won:false,delivered:false,best:0,bestCombo:null,cashGain:0,log:[],stage:o.stage||0,cap:o.cap||STAR_CAP[o.stage||0],marketing:1,lastCombo:null,sigsShipped:{},target:o.target||0};
  M.cells=new Array(M.W*M.H).fill(null);if(o.bossKey)M.pub={...M.pub,boss:PUBLISHERS[o.bossKey].boss};M.rules=o.rules||[];M.rule=Object.assign({},...M.rules.map(r=>RULES[r]));const P=activeP(M);M.w={...M.pub.w};
  M.wires=Math.max(1,(o.wires!=null?o.wires:4)+P.reduce((a,p)=>a+(p.wires||0),0)+(M.rule.wires||0));M.wiresMax=M.wires;
  M.reorgs=(o.reorgs!=null?o.reorgs:2)+P.reduce((a,p)=>a+(p.reorg||0),0);
  M.cross=P.reduce((a,p)=>a+(p.cross||0),0);M.size=(typeof WSIZE!=="undefined"?WSIZE:5)+P.reduce((a,p)=>a+(p.size||0),0);M.maxLen=M.rule.maxLen||99;M.emptyMax=M.rule.emptyMax!=null?M.rule.emptyMax:Infinity;
  M.gravity=!o.layout&&!(o.fill!=null);
  if(o.cells&&o.cells.length===M.W*M.H){M.cells=o.cells.map(c=>isTile(c)?{id:MNID++,k:c.k,lv:c.lv,t:c.t,bid:c.bid,hack:c.hack,silo:c.silo}:(c&&c.k==='hole'?{id:MNID++,k:'hole',age:0}:null))}
  else{const fill=o.fill!=null?o.fill:Math.round(M.W*M.H*.62);for(let i=0;i<fill;i++)spawnTile(M)}
  M.queue=[];refillQ(M);
  const hn=(o.holes||0)-M.cells.filter(c=>c&&c.k==='hole').length;for(let i=0;i<hn;i++)spawnBlock(M,'hole');
  for(let i=0;i<(M.rule.burnStart||0);i++)spawnBlock(M,'burn');
  const nb=(o.bugs||0)+(M.rule.bugs||0)+P.reduce((a,p)=>a+(p.bugs||0),0);for(let i=0;i<nb;i++)spawnBlock(M,'bug');
  M.hz=o.hz||{};M.clv=o.clv||{};M.beaten=o.beaten||0;for(let i=0;i<(M.hz.bug||0);i++)spawnBlock(M,'bug');for(let i=0;i<(M.hz.fire||0);i++)spawnBlock(M,'burn');
  if(M.gravity){settle(M);fillTop(M,false)}
  M.crack=new Set();for(let i=0;i<(M.hz.crack||0);i++){const ok=M.cells.map((c,j)=>j).filter(j=>!(M.cells[j]&&M.cells[j].k==='hole')&&!M.crack.has(j));if(ok.length)M.crack.add(mpick(M,ok))}
  for(let i=0;i<(M.hz.hackStart||0);i++)hackOne(M);const ns=(M.hz.silo||0)-M.cells.filter(c=>c&&c.silo).length;for(let i=0;i<ns;i++)siloOne(M);
  if(o.layout){M.cells.fill(null);o.layout.forEach(([x,y,k,lv])=>M.cells[idx(M,x,y)]=k?{id:MNID++,k,lv:lv||1}:null)}
  if(!anyMove(M))reshuffle(M);return M}
function activeFeatsM(M){return M.feats.filter((f,i)=>!(M.rule&&M.rule.lockFirst&&i===0)&&!(M.frozen&&M.frozen.has(f.uid)))}
function activeP(M){return activeFeatsM(M).map(f=>perk(f.id,f.lv))}
function empties(M){const e=[];M.cells.forEach((c,i)=>{if(!c)e.push(i)});return e}
// stars that drop in lean low: you build the high ones (stage cap decides the top)
function rollTile(M){let k=wpick(M,M.w),spec=null;if(M.backlog&&M.backlog.length){if(!M.bag||!M.bag.length){M.bag=M.backlog.slice();for(let i=M.bag.length-1;i>0;i--){const j=Math.floor(mrnd(M)*(i+1));[M.bag[i],M.bag[j]]=[M.bag[j],M.bag[i]]}}spec=M.bag.pop();k=spec.k}
  const cap=M.cap;const ws=[0,1,.55,.3,.18,.1].slice(0,cap+1);let r=mrnd(M)*ws.reduce((a,b)=>a+b,0),lv=1;for(let j=1;j<=cap;j++){if(r<ws[j]){lv=j;break}r-=ws[j]}
  if(spec)lv=Math.min(MAXLV,lv+(spec.lv||1)-1);
  if(k==='art'&&activeP(M).some(p=>p.artUp))lv=Math.min(MAXLV,lv+1);const o={k,lv};if(spec){o.bid=spec.bid;if(spec.t)o.t=spec.t==='offsite'?'wild':spec.t}return o}
function refillQ(M){while(M.queue.length<5)M.queue.push(rollTile(M))}
function spawnTile(M,fromQ,cell){const e=empties(M);if(!e.length)return null;const ci=cell?idx(M,cell[0],cell[1]):-1;const i=ci>=0&&!M.cells[ci]?ci:mpick(M,e);const t=fromQ?M.queue.shift():rollTile(M);if(fromQ)refillQ(M);M.cells[i]={id:MNID++,k:t.k,lv:t.lv,t:t.t,bid:t.bid};return i}
/* v38 backlog gravity: tiles fall down, holes stay put, new work drops in from the top */
function settle(M){const F=[];for(let x=0;x<M.W;x++){let y=M.H-1;while(y>=0){while(y>=0&&M.cells[idx(M,x,y)]&&M.cells[idx(M,x,y)].k==='hole')y--;const bot=y;while(y>=0&&!(M.cells[idx(M,x,y)]&&M.cells[idx(M,x,y)].k==='hole'))y--;const top=y+1;
  let w=bot;for(let r=bot;r>=top;r--){const i=idx(M,x,r),c=M.cells[i];if(c){if(r!==w){M.cells[idx(M,x,w)]=c;M.cells[i]=null;F.push([idx(M,x,w),w-r])}w--}}}}return F}
function fillTop(M,fromQ){const S=[];for(let x=0;x<M.W;x++){const col=[];for(let y=0;y<M.H;y++)if(!M.cells[idx(M,x,y)])col.push(y);col.forEach(y=>{const t=fromQ?M.queue.shift():rollTile(M);if(fromQ)refillQ(M);const i=idx(M,x,y);M.cells[i]={id:MNID++,k:t.k,lv:t.lv,t:t.t,bid:t.bid};S.push([i,col.length])})}return S}
function siloOne(M){const ts=[];M.cells.forEach((c,i)=>{if(isTile(c)&&!c.silo&&!c.hack&&c.lv<MAXLV&&c.t!=='offsite')ts.push(i)});if(!ts.length||M.cells.filter(c=>c&&c.silo).length>=5)return null;const i=mpick(M,ts);M.cells[i].silo=1;return i}
function hackOne(M){const ts=[];M.cells.forEach((c,i)=>{if(isTile(c)&&!c.hack&&c.lv<MAXLV)ts.push(i)});if(!ts.length||M.cells.filter(c=>c&&c.hack).length>=3)return null;const i=mpick(M,ts);M.cells[i].hack=1;return i}
function spreadFrom(M,k,make){const src=[];M.cells.forEach((c,i)=>{if(c&&c.k===k)src.push(i)});if(!src.length)return null;for(let t=0;t<8;t++){const s=mpick(M,src),x=s%M.W,y=(s/M.W)|0;const nb=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>[x+a,y+b]).filter(([a,b])=>isTile(at(M,a,b))&&at(M,a,b).lv<MAXLV);if(nb.length){const [a,b]=mpick(M,nb);const j=idx(M,a,b);M.cells[j]=make();return j}}return null}
function spawnBlock(M,k){const e=empties(M);if(!e.length)return null;const i=mpick(M,e);M.cells[i]={id:MNID++,k,age:0};return i}
// ---------- wires: any tile joins any tile, up to M.size tiles ----------
const isWork=c=>isTile(c)&&c.lv<MAXLV,isFin=c=>isTile(c)&&c.lv>=MAXLV;
function chain(M,path){const used=[];path.forEach((p,i)=>{if(isTile(at(M,...p)))used.push(i)});return {used,ref:used.length?at(M,...path[used[used.length-1]]):null}}
function canStep(M,path,x,y){const last=path[path.length-1];if(Math.abs(last[0]-x)+Math.abs(last[1]-y)!==1)return false;const c=at(M,x,y);if(c===undefined)return false;
  if(path.some(p=>p[0]===x&&p[1]===y))return false;if(path.length>=M.maxLen)return false;
  if(!c){let run=0;for(let i=path.length-1;i>=0&&at(M,...path[i])===null;i--)run++;return run<M.emptyMax}
  if(!isTile(c))return false;const ch=chain(M,path);if(ch.used.length>=M.size)return false;return fits(ch.used.map(i=>at(M,...path[i])),c,M.stairs!==false)}
// a sprint is either ALL the same colour (any ★) or ALL the same ★ (any colour)
function isLadder(ts){if(ts.length<2)return false;const d=ts[1].lv-ts[0].lv;if(Math.abs(d)!==1)return false;for(let i=1;i<ts.length;i++)if(ts[i].lv-ts[i-1].lv!==d)return false;return true}
const sameCol=ts=>new Set(ts.filter(t=>t.t!=='wild'&&!t.hack).map(t=>t.k)).size<=1;const sameStar=ts=>new Set(ts.filter(t=>!t.hack).map(t=>t.lv)).size<=1;
/* v52 chain rule: each tile only has to link to the one before it: same colour, same ★, or one ★ up/down */
// v67: st=false only in the first Boot Camp drills
const link=(a,b,st=true)=>{if(a.t==='wild'||b.t==='wild'||a.hack||b.hack)return true;if(a.silo||b.silo)return a.k===b.k;return a.k===b.k||a.lv===b.lv||(st&&Math.abs(a.lv-b.lv)===1)};
const linkWhy=(a,b)=>(a.t==='wild'||b.t==='wild'||a.hack||b.hack)?['🃏','#fff']:a.k===b.k?['●',KINDS[b.k].c]:a.lv===b.lv?['★=','#ffd166']:['±1','#7cf'];
const chainOK=(ts,st)=>ts.every((t,i)=>!i||link(ts[i-1],t,st));
function fits(ts,c,st){if(!ts.length)return true;return link(ts[ts.length-1],c,st)}
const wireKind=ts=>ts.length<2?null:ts.every(t=>t.k===ts[0].k)&&ts.every(t=>t.lv===ts[0].lv)?'both':ts.every(t=>t.k===ts[0].k)?'colour':'star';
var JOINRULE='free';
// fuse: ★5s already on the sprint ship off; the other stars add up and pop a new ★5 every 5; the leftover becomes one tile where you let go
function fuse(M,path){let acc=0,seg=[],bursts=[],shipped=[];const tiles=chain(M,path).used.map(i=>({p:path[i],c:at(M,...path[i])}));
  tiles.forEach(o=>{if(isFin(o.c)){shipped.push(o);return}acc+=o.c.lv*(o.c.t==='polish'?2:1);seg.push(o);while(acc>=MAXLV){bursts.push({tiles:seg.slice(),pop:o.p,kind:o.c.k,lv:MAXLV});acc-=MAXLV;seg=[]}});
  const ov=activeP(M).reduce((a,p)=>a+(p.overflow||0),0);if(ov&&acc>0)acc=Math.min(MAXLV-1,acc+ov);
  const lastW=[...tiles].reverse().find(o=>!isFin(o.c));const rest=acc>0&&lastW?{tiles:seg,pop:path[path.length-1],lv:acc,kind:lastW.c.k}:null;
  return {tiles,bursts,rest,shipped,ship:shipped.length>0}}
const PAT=Object.fromEntries(COMBOS.map(c=>[c.p,c.k]));
function comboOf(kinds){const cnt={};kinds.forEach(k=>cnt[k]=(cnt[k]||0)+1);const v=Object.values(cnt).sort((a,b)=>b-a);let p=v.join('');if(!PAT[p]){/* 6–7 tile sprints (Big Team): read the best 5 */const t=[];let left=5;for(const x of v){const y=Math.min(x,left);if(y>0)t.push(y);left-=y}p=t.sort((a,b)=>b-a).join('')}return PAT[p]||'solo'}
function evalWire(M,path){if(!path||path.length<2)return null;const s=at(M,...path[0]);if(!isTile(s))return null;const e=at(M,...path[path.length-1]);const P=activeP(M);
  const f=fuse(M,path);let ok=isTile(e)&&f.tiles.length>=2&&M.wires>0;const kinds=f.tiles.map(o=>o.c.k);const lines=[];
  const ex=path[path.length-1];const squash=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[ex[0]+dx,ex[1]+dy]).filter(([x,y])=>{const c=at(M,x,y);return c&&c.k==='bug'});
  // Chips: 1 per ★ (+ hires, + Features)
  let ck=comboOf(kinds);const nw=f.tiles.filter(o=>o.c.t==='wild'||o.c.hack).length;if(nw&&nw<=3){const KS=Object.keys(KINDS);const base0=f.tiles.filter(o=>o.c.t!=='wild'&&!o.c.hack).map(o=>o.c.k);const tryA=(arr,left)=>{if(!left){const c2=comboOf(arr);if(CMB[c2].c*CMB[c2].m>CMB[ck].c*CMB[ck].m)ck=c2;return}KS.forEach(k=>tryA([...arr,k],left-1))};tryA(base0,nw)}if(P.some(p=>p.cut)&&ck==='core')ck='all';
  const TS=f.tiles.map(o=>o.c);const sameK=sameCol(TS),sameS=sameStar(TS),lad=TS.length>=3&&isLadder(TS);let okShape=chainOK(TS,M.stairs!==false);
  if(lad){const lk='ladder'+Math.min(5,TS.length);if(CMB[lk].c*CMB[lk].m>=CMB[ck].c*CMB[ck].m)ck=lk}
  const plv=(M.clv&&M.clv[ck])||0;const base=CMB[ck].c+plv*patchPts(ck);if(plv)lines.push(`🩹Lv${plv+1}`);let chips=base;if(!okShape)ok=false;const tileChips=f.tiles.map(o=>M.rule.half===o.c.k||(M.rule.midOnly&&(o.c.lv<2||o.c.lv>4))?0:o.c.lv+(M.hire[o.c.k]||0));tileChips.forEach(v=>chips+=v);const empties=path.filter(q=>at(M,...q)===null).length;P.forEach(p=>{if(p.tileChips)chips+=p.tileChips*f.tiles.length;if(p.tight&&!f.shipped.length)chips+=p.tight;if(p.short)chips+=p.short*Math.max(0,8-path.length)});const hl=f.tiles.reduce((a,o)=>a+(M.hire[o.c.k]||0),0);if(hl)lines.push(`🧑‍💼+${hl}`);
  P.forEach(p=>{if(p.chips)chips+=p.chips;if(p.shipChips)chips+=p.shipChips*f.shipped.length});if(f.shipped.length){chips+=10*f.shipped.length;lines.push(`📦+${10*f.shipped.length}`)}
  const nCr=TS.filter(t=>t.t==='crunch').length;if(nCr){let hz=0;f.tiles.filter(o=>o.c.t==='crunch').forEach(o=>{for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const c=at(M,o.p[0]+dx,o.p[1]+dy);if(c&&(['bug','burn','hole'].includes(c.k)||c.hack||c.silo))hz++}});if(hz)lines.push(`💥 clears ${hz}`)}if(TS.some(t=>t.t==='polish'))lines.push('✨ ★×2');
  const lvCount=l=>TS.filter(t=>t.lv===l).length;activeFeatsM(M).forEach(fe=>{const p=perk(fe.id,fe.lv),F=FEAT[fe.id];let c=0;if(p.lvChips)for(const l in p.lvChips)c+=p.lvChips[l]*lvCount(+l);if(p.lvChipX)for(const l in p.lvChipX)c+=(p.lvChipX[l]-1)*(+l)*lvCount(+l);if(p.ckChips&&p.ckChips[ck])c+=p.ckChips[ck];if(p.kChips)for(const k in p.kChips)c+=p.kChips[k]*kinds.filter(x=>x===k).length;if(p.restChips&&f.rest)c+=p.restChips*f.rest.lv;if(c){chips+=c;lines.push(`${F.i}+${c}`)}});
  // Mult: tiles in a work sprint, the combo when shipping
  let mult=CMB[ck].m+plv*patchSyn(ck),sig=null;if(f.shipped.length)mult+=f.shipped.length;const nOff=TS.filter(t=>t.t==='offsite').length;if(nOff){mult+=4*nOff;lines.push(`☕+${4*nOff}`)}const key=sigKey(kinds);if(key.length>=2&&SIGS[key])sig=key;
  const mix=P.reduce((a,p)=>a+(p.mix3&&new Set(kinds).size>=3?p.mix3:0),0);if(mix){mult+=mix;lines.push(`🖋️+${mix}`)}
  const C=CMB[ck];const boost=M.pub.boost&&M.pub.boost[ck];if(boost){mult+=boost;lines.push(`${M.pub.i}+${boost}`)}
  const used=new Set(kinds);const trig=[];P.length&&activeFeatsM(M).forEach(fe=>{const p=perk(fe.id,fe.lv);let c=0;if(p.chips)c+=p.chips;if(p.tileChips)c+=p.tileChips*f.tiles.length;if(p.shipChips)c+=p.shipChips*f.shipped.length;if(p.tight&&!f.shipped.length)c+=p.tight;if(p.short)c+=p.short*Math.max(0,8-path.length);if(c)trig.push({id:fe.id,t:'+'+c,chips:1})});
  activeFeatsM(M).forEach(fe=>{const p=perk(fe.id,fe.lv),F=FEAT[fe.id];let a=0;if(p.kmult)for(const k in p.kmult)if(used.has(k))a+=p.kmult[k];if(p.firstMult&&M.used===0)a+=p.firstMult;if(p.smallMult&&f.tiles.length<=3)a+=p.smallMult;if(p.popMult)a+=p.popMult*f.bursts.length;if(p.mult)a+=p.mult;if(p.grow&&p.grow.kind==='syn'&&fe.s)a+=Math.round(fe.s);if(p.lvMult)for(const l in p.lvMult)a+=p.lvMult[l]*TS.filter(t=>t.lv===+l).length;if(p.pairMult&&/^(collab|p21|two|p211|p221|p2111|crew)$/.test(ck))a+=p.pairMult;if(a){mult+=a;lines.push(`${F.i}+${a}`);trig.push({id:fe.id,t:'+'+a})}});
  let xm=1;activeFeatsM(M).forEach(fe=>{const p=perk(fe.id,fe.lv),F=FEAT[fe.id];let k=1;if(p.xmult)k*=p.xmult;if(p.last&&M.wires===1)k*=p.last;if(p.early)k*=M.used<2?p.early:0.75;if(p.squash&&squash.length)k*=p.squash;
    if(p.loot)k*=1+Math.floor(((M.seed>>>9)%1000)/1000*(p.loot*2-1))/2;if(p.popX&&f.bursts.length)k*=p.popX;if(p.fireworks&&f.bursts.length>=3)k*=p.fireworks;if(p.shipX&&f.shipped.length>=3)k*=p.shipX;if(p.comboX&&p.comboX[ck])k*=p.comboX[ck];if(p.threeX&&TS.length===3)k*=p.threeX;if(p.grow&&p.grow.kind==='x'&&fe.s)k*=1+fe.s;if(p.patchX){const pl=Object.values(M.clv||{}).reduce((a,b)=>a+b,0);if(pl)k*=1+p.patchX*pl}if(p.bossX&&M.beaten)k*=1+p.bossX*M.beaten;if(p.midX&&TS.every(t=>t.lv>=2&&t.lv<=4))k*=p.midX;if(p.sigX&&sig&&p.sigX[sig])k*=p.sigX[sig];
    if(k!==1){xm*=k;lines.push(`${F.i}×${+k.toFixed(2)}`);trig.push({id:fe.id,t:'×'+(+k.toFixed(2))})}});
  if(M.rule.allX2&&ck==='all'){xm*=2;lines.push('⚖️×2')}if(M.rule.noAllHalf&&ck==='all'){xm*=0.5;lines.push('⚖️×0.5')}if(M.rule.halfShip&&f.ship){xm*=0.5;lines.push('⚖️×0.5')}if(M.rule.noSmall&&f.tiles.length<=2){xm=0;lines.push('⚖️ 2 tiles ×0')}if(M.rule.zero&&M.rule.zero.includes(ck)){xm=0;lines.push('⚖️ ×0')}if(M.rule.bigHalf&&TS.length>=5){xm*=0.5;lines.push('⚖️×0.5')}
  const hacked=f.tiles.filter(o=>o.c&&o.c.hack).length;if(hacked)lines.push(`🎲 ×0.5–×2${hacked>1?' ('+hacked+' rolls)':''}`);
  const cracks=M.crack?path.filter(p=>M.crack.has(idx(M,p[0],p[1]))).length:0;if(cracks)lines.push(`⚠️ breaks ${cracks}`);
  if(M.marketing>1){xm*=M.marketing;lines.push(`📈×${M.marketing}`)}
  if(M.rule.noRepeat&&M.lastCombo===ck){xm=0;lines.push('⚖️ same combo ×0')}
  const multT=Math.round(mult*xm*100)/100;const score=Math.round(chips*mult*xm);
  const top={ck,C};const groups=[{ck,C,sig,sum:chips,m:multT,pop:f.bursts.length>0,ship:f.ship,kinds}];
  return {ok,f,ck,C,sig,trig,chips,base,tileChips,baseMult:CMB[ck].m,mult,xm,multT,score,lines,squash,top,groups,len:path.length,kinds,hacked,cracks,path}}
/* v36: new tiles land only in the cells the sprint cleared, in sprint order (predictable) */
function landing(M,f){const K=p=>p[0]+','+p[1];const occ=new Set(f.bursts.map(b=>K(b.pop)));const tc=new Set(f.tiles.map(o=>K(o.p)));
  if(f.rest){const p=f.rest.pop;if((!at(M,...p)||tc.has(K(p)))&&!occ.has(K(p)))occ.add(K(p));else{const q=f.tiles.map(o=>o.p).reverse().find(q=>!occ.has(K(q)));if(q)occ.add(K(q))}}
  const free=f.tiles.map(o=>o.p).filter(p=>!occ.has(K(p)));const n=Math.max(1,f.tiles.length-f.bursts.length-(f.rest?1:0));return free.slice(0,n)}
function applyWire(M,path){const ev=evalWire(M,path);if(!ev||!ev.ok||M.done)return null;const f=ev.f;if(M.pub&&M.pub.boss&&M.pub.boss.pivot&&M.boss){const POOL=['noSmall','noRepeat','halfCode','halfArt','halfShip','noAll','maxLen6','onlyMid','bigHalf','noBig5'].filter(k=>RULES[k]&&!M.rules.includes(k));const k=POOL[Math.floor(mrnd(M)*POOL.length)];M.rules=[k];M.rule=Object.assign({},RULES[k]);M.maxLen=M.rule.maxLen||99;ev.pivot=k}
  f.tiles.forEach(o=>{if(o.c.t==='funded')M.funded=(M.funded||0)+1});M.feats.forEach(fe=>{if(M.rule&&M.rule.lockFirst&&M.feats[0]===fe)return;if(M.frozen&&M.frozen.has(fe.uid))return;const p=perk(fe.id,fe.lv);if(!p.grow)return;const g=p.grow;if(g.on==='sprint')fe.s=(fe.s||0)+g.per;else if(g.on==='ship5')fe.s=(fe.s||0)+g.per*f.shipped.length;else if(g.on==='streak'){fe.s=(ev.ck==='all'||ev.ck==='dept')?0:(fe.s||0)+g.per}fe.s=Math.round(fe.s*100)/100});const LAND=(typeof process!=="undefined"&&process.env&&process.env.OLDSPAWN)?[]:landing(M,f);M.used++;M.wires--;
  f.tiles.forEach(o=>M.cells[idx(M,o.p[0],o.p[1])]=null);
  ev.broke=[];if(M.crack&&ev.cracks){path.forEach(p=>{const j=idx(M,p[0],p[1]);if(M.crack.has(j)){M.crack.delete(j);M.cells[j]={id:MNID++,k:'hole',age:0};ev.broke.push(j)}})}
  const freeCell=p=>!at(M,...p)?p:f.tiles.map(o=>o.p).reverse().find(q=>!at(M,...q));
  f.bursts.forEach(b=>{const q=freeCell(b.pop);if(q)M.cells[idx(M,q[0],q[1])]={id:MNID++,k:b.kind,lv:MAXLV,pop:1}});
  if(f.rest){const p=f.rest.pop;const free=!at(M,...p)?p:f.tiles.map(o=>o.p).reverse().find(q=>!at(M,...q));if(free)M.cells[idx(M,free[0],free[1])]={id:MNID++,k:f.rest.kind,lv:f.rest.lv,pop:1}}
  ev.squash.forEach(([x,y])=>{M.cells[idx(M,x,y)]=null});
  ev.blast=[];f.tiles.filter(o=>o.c.t==='crunch').forEach(o=>{for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const x=o.p[0]+dx,y=o.p[1]+dy;if(x<0||y<0||x>=M.W||y>=M.H)continue;const j=idx(M,x,y),c=M.cells[j];let hit=false;if(c&&['bug','burn','hole'].includes(c.k)){M.cells[j]=null;hit=true}else if(c&&(c.hack||c.silo)){delete c.hack;delete c.silo;hit=true}if(M.crack&&M.crack.has(j)){M.crack.delete(j);hit=true}if(hit)ev.blast.push(j)}});
  if(ev.hacked)hackRoll(M,ev);M.score+=ev.score;M.marketing=1;M.lastCombo=ev.ck;if(ev.sig)M.sigsShipped[ev.sig]=1;if(f.shipped.length>=3)M.cashGain+=activeP(M).reduce((a,p)=>a+(p.cash3||0),0);
  if(ev.score>M.best){M.best=ev.score;M.bestCombo=ev.ck}
  ev.spread=[];if(M.hz.fire){const j=spreadFrom(M,'burn',()=>({id:MNID++,k:'burn',age:-1}));if(j!=null)ev.spread.push(j)}
  M.cells.forEach((c,i)=>{if(c&&c.k==='burn'){c.age++;if(c.age>=3)M.cells[i]=null}});
  if(M.hz.bugSpread&&M.used%M.hz.bugSpread===0&&M.cells.filter(c=>c&&c.k==='bug').length<6){const j=spreadFrom(M,'bug',()=>({id:MNID++,k:'bug',age:0}));if(j!=null)ev.spread.push(j)}
  const bugEvery=M.rule.bugEvery||M.pub.bugEvery||0;ev.spawned=[];ev.falls=[];
  if(M.gravity){ev.falls=settle(M);if(bugEvery&&M.used%bugEvery===0)spawnBlock(M,'bug');activeP(M).forEach(p=>{if(p.debt&&M.used%p.debt===0)spawnBlock(M,'bug');if(p.burn)spawnBlock(M,'burn')});const sp=fillTop(M,true);ev.spawned=sp.map(s=>s[0]);ev.drops=sp;if(M.hz.hackEvery&&M.used%M.hz.hackEvery===0){const j=hackOne(M);if(j!=null)ev.hackIn=j}if(M.hz.siloEvery&&M.used%M.hz.siloEvery===0){const j=siloOne(M);if(j!=null)ev.siloIn=j}}
  else{const removed=f.tiles.length-f.bursts.length-(f.rest?1:0);for(let i=0;i<Math.max(1,removed);i++){const j=spawnTile(M,true,LAND[i]);if(j!=null)ev.spawned.push(j)}
  if(bugEvery&&M.used%bugEvery===0)spawnBlock(M,'bug')}
  if(M.rule.demolish&&M.used%M.rule.demolish===0){const ts=[];M.cells.forEach((c,i)=>{if(isTile(c))ts.push(i)});if(ts.length){const i=mpick(M,ts);M.cells[i]={id:MNID++,k:'hole',age:0};ev.demolished=i}}
  if(!M.gravity)activeP(M).forEach(p=>{if(p.debt&&M.used%p.debt===0)spawnBlock(M,'bug');if(p.burn)spawnBlock(M,'burn')});
  if(!M.done&&!anyMove(M)){if(M.reorgs>0)M.reorgs--;reshuffle(M);M.autoReorg=true;M.autoReorgs=(M.autoReorgs||0)+1}
  M.log.push(ev);endCheck(M);return ev}
const passed=M=>M.score>=M.target;
function endCheck(M){if(M.wires<1){M.done=true;M.won=passed(M)}}
function shipEarly(M){if(M.done)return null;if(!passed(M))return 'Reach the 🎯 target first.';M.done=true;M.won=true;M.early=M.wires;return null}
const joinsTile=(a,b)=>isTile(a)&&isTile(b)&&(a.k===b.k||a.lv===b.lv);
function anyMove(M){for(let i=0;i<M.cells.length;i++){const a=M.cells[i];if(!isTile(a))continue;const seen=new Set([i]);const q=[i];while(q.length){const j=q.shift();const x=j%M.W,y=(j/M.W)|0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const b=at(M,x+dx,y+dy);if(b===undefined)continue;const k=idx(M,x+dx,y+dy);if(seen.has(k))continue;seen.add(k);if(joinsTile(a,b))return true;if(b===null)q.push(k)}}}return false}
function reshuffle(M){for(let t=0;t<30;t++){const tiles=M.cells.filter(isTile);const rest=M.cells.map(c=>c&&!isTile(c)?c:null);const free=[];rest.forEach((c,i)=>{if(!c)free.push(i)});
    for(let i=free.length-1;i>0;i--){const j=Math.floor(mrnd(M)*(i+1));[free[i],free[j]]=[free[j],free[i]]}M.cells=rest;tiles.forEach((c,k)=>M.cells[free[k]]=c);if(anyMove(M))return}}
function reorg(M){if(M.reorgs<1||M.done)return 'No 🔄 Reorgs left.';M.reorgs--;reshuffle(M);return null}
function useSkill(M,key,x,y){const c=at(M,x,y);if(c===undefined)return 'Tap a cell on the board.';
  if(key==='tech'){if(!isTile(c))return 'Tap a tile.';if(c.lv>=MAXLV)return 'Already ★5.';c.lv++;c.pop=1}
  else if(key==='art'||key==='sound'||key==='anim'||key==='code'){if(!isTile(c))return 'Tap a tile.';c.k=key;c.pop=1}
  else if(key==='design'){if(!isTile(c))return 'Tap a tile.';const n=[[0,-1],[0,1],[1,0],[-1,0]].map(([dx,dy])=>[x+dx,y+dy]).find(([a,b])=>{const q=at(M,a,b);return q===null||isTile(q)});if(!n)return 'No room next to that tile.';M.cells[idx(M,n[0],n[1])]={id:MNID++,k:c.k,lv:c.lv,pop:1}}
  else if(key==='producer'){if(!c||isTile(c))return 'Tap a 🐛, 🔥 or 🚧.';const lvP=(M.dirLv&&M.dirLv.producer)||1;if(lvP>=2){const kk=c.k;M.cells=M.cells.map(q=>q&&q.k===kk?null:q)}else M.cells[idx(M,x,y)]=null;if(M.gravity){settle(M);fillTop(M,true)}}return null}
function useContract(M,key){if(key==='bugbash'){M.cells=M.cells.map(c=>c&&!isTile(c)?null:c);if(M.gravity){settle(M);fillTop(M,true)}}
  else if(key==='overtime'){M.wires++;M.wiresMax++}else if(key==='outsource'){const cnt={};M.cells.filter(isTile).forEach(c=>cnt[c.k]=(cnt[c.k]||0)+1);const top=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0];const ts=M.cells.filter(c=>isTile(c)&&c.k!==top);for(let i=0;i<3&&ts.length;i++){const c=ts.splice(Math.floor(mrnd(M)*ts.length),1)[0];c.k=top;c.pop=1}}
  else if(key==='marketing')M.marketing=3;else if(key==='reorgc')M.reorgs+=2;return null}
// ---------- the bot / hint finger: DFS sprints, prefer ones that deliver, else ones that build toward it ----------
function wireValid(M,p){for(let i=1;i<p.length;i++)if(!canStep(M,p.slice(0,i),p[i][0],p[i][1]))return false;return true}
var BOTPOP=25,BOTSMALL=0.5;
function bestWire(M){let best=null,bs=-1e18,nodes=0;
  const consider=(path)=>{const ev=evalWire(M,path);if(!ev||!ev.ok)return;let v=ev.score;
    // planning: value finished ★5s made by work sprints (worth shipping later), and don't ship small batches early
    v+=ev.f.bursts.length*(M.wires>1?BOTPOP:0);if(v>bs){bs=v;best=path.slice()}};
  const dfs=(path)=>{if(++nodes>4000)return;const l=at(M,...path[path.length-1]);if(path.length>1&&isTile(l))consider(path);if(path.length>=Math.min(M.maxLen,12))return;
    const p=path[path.length-1];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=p[0]+dx,y=p[1]+dy;if(!canStep(M,path,x,y))continue;path.push([x,y]);dfs(path);path.pop()}};
  const starts=[];for(let i=0;i<M.cells.length;i++)if(isTile(M.cells[i]))starts.push(i);starts.sort((a,b)=>M.cells[b].lv-M.cells[a].lv);
  const per=Math.max(60,Math.floor(4000/starts.length));for(const i of starts){const n0=nodes;const lim=n0+per;const d2=(path)=>{if(nodes>lim)return;dfs(path)};nodes=n0;const save=nodes;dfs.lim=lim;
    (function go(path){if(++nodes>lim)return;const l=at(M,...path[path.length-1]);if(path.length>1&&isTile(l))consider(path);if(path.length>=Math.min(M.maxLen,12))return;const p=path[path.length-1];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=p[0]+dx,y=p[1]+dy;if(!canStep(M,path,x,y))continue;path.push([x,y]);go(path);path.pop()}})([[i%M.W,(i/M.W)|0]])}
  return best}
function botMove(M){return bestWire(M)}
const rulesOf=(pub,mi,last)=>mi===last?PUBLISHERS[pub].boss.rules:mi===last-1?PUBLISHERS[pub].boss.rules.slice(0,1):[];

// v79: hacked tiles are a gamble. They still link to anything; what they do to the sprint is only revealed on release.
const HACK_ROLL=[{w:15,i:'🎰',n:'Jackpot',x:2},{w:15,i:'💾',n:'Data leak',x:1.5},{w:15,i:'💰',n:'Crypto stash',x:1,cash:2},{w:35,i:'🦠',n:'Malware',x:.5},{w:20,i:'🔒',n:'Ransomware',x:.75}];
function hackRoll(M,ev){ev.gamble=[];ev.preGamble=ev.score;for(let h=0;h<ev.hacked;h++){let r=mrnd(M)*100,o=HACK_ROLL[0];for(const q of HACK_ROLL){if(r<q.w){o=q;break}r-=q.w}ev.score=Math.round(ev.score*o.x);if(o.cash)M.funded=(M.funded||0)+o.cash;ev.gamble.push(o)}}
