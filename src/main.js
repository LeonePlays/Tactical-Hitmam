import * as THREE from 'three';

const app=document.querySelector('#app');
let scene,camera,renderer,clock,player,world=[],guards=[],targets=[],cover=[],keys={},disguise=0,detect=0,mode='menu',mission=null,eliminated=false,extracted=false,gameOver=false,drag=false,stick={x:0,y:0};
const save=JSON.parse(localStorage.getItem('sombra-save')||'{"merces":120,"prestige":1,"completed":[]}');
const gangs=[
 {name:'Sindicato Coral',theme:'#d95f59',target:'Mauro Ravel',clue:'Anel vermelho'},
 {name:'Rede Ímã',theme:'#50a9a0',target:'Elena Brite',clue:'Relógio metálico'},
 {name:'Clube Vértice',theme:'#8a78d8',target:'Juno Áster',clue:'Lapela triangular'}
];

function ui(html){app.innerHTML=html}
function mat(c){return new THREE.MeshStandardMaterial({color:c,roughness:.75})}
function box(w,h,d,c,x=0,y=h/2,z=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);world.push(m);return m}
function actor(c,s=1){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.BoxGeometry(.75*s,1.1*s,.55*s),mat(c));body.position.y=.55*s;g.add(body);const head=new THREE.Mesh(new THREE.BoxGeometry(.62*s,.62*s,.62*s),mat('#e4b58c'));head.position.y=1.38*s;g.add(head);scene.add(g);return g}

function init3D(){
 scene=new THREE.Scene();scene.background=new THREE.Color('#9bc2d4');scene.fog=new THREE.Fog('#9bc2d4',18,55);
 camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,100);renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;app.appendChild(renderer.domElement);
 scene.add(new THREE.HemisphereLight('#dceeff','#60705c',1.8));const sun=new THREE.DirectionalLight('#fff4d6',2);sun.position.set(-12,20,10);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);clock=new THREE.Clock();
}
function clearWorld(){[...world,...guards,...targets].forEach(o=>scene.remove(o));world=[];guards=[];targets=[];player&&scene.remove(player)}
function makeFloor(w=38,d=38,c='#7a9d78'){const f=new THREE.Mesh(new THREE.PlaneGeometry(w,d),mat(c));f.rotation.x=-Math.PI/2;f.receiveShadow=true;scene.add(f);world.push(f)}

function menu(){mode='menu';ui(`<div class="screen"><div class="panel"><h1 class="brand">SOMBRA<br><span class="accent">FREELANCE</span></h1><p class="tag">Infiltre. Identifique. Extraia.</p><div class="btnRow"><button class="btn" id="play">JOGAR</button><button class="btn secondary" id="how">COMO JOGAR</button></div><p>Merces: ${save.merces} · Prestígio: ${save.prestige}/5</p></div></div>`);document.querySelector('#play').onclick=safehouse;document.querySelector('#how').onclick=()=>alert('WASD: mover · Mouse: câmera · E: interagir · F: eliminar · Shift: correr · C: agachar.');}
function safehouse(){mode='safehouse';ui(`<div class="screen"><div class="panel"><h2>BASE OPERACIONAL</h2><p>Escolha uma operação</p><div class="cards" id="cards"></div><div class="btnRow"><button class="btn" id="go">INICIAR MISSÃO</button></div></div></div>`);let chosen=0;const cards=document.querySelector('#cards');gangs.forEach((g,i)=>{const el=document.createElement('div');el.className='card'+(i===chosen?' selected':'');el.innerHTML=`<h3>${g.name}</h3><p>Alvo: ${g.target}<br>Showdown disponível</p>`;el.onclick=()=>{chosen=i;[...cards.children].forEach((c,j)=>c.classList.toggle('selected',j===i))};cards.append(el)});document.querySelector('#go').onclick=()=>missionStart(chosen)}

function missionStart(index){mission=index;mode='mission';clearWorld();makeFloor(42,42,'#788d79');
 // perimeter and modular rooms
 box(42,3,.5,'#4a5564',0,1.5,-21);box(42,3,.5,'#4a5564',0,1.5,21);box(.5,3,42,'#4a5564',-21,1.5,0);box(.5,3,42,'#4a5564',21,1.5,0);
 box(12,3,.7,'#66788a',-8,1.5,-8);box(.7,3,12,'#66788a',-2,1.5,-2);box(10,3,.7,'#66788a',10,1.5,-11);box(.7,3,9,'#66788a',15,1.5,-6.5);
 // extraction marker
 const marker=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,.12,16),mat('#f1c75b'));marker.position.set(18,.08,18);marker.userData.marker=true;scene.add(marker);world.push(marker);
 // cover and props
 [[-14,-14],[14,-14],[-14,14],[8,14],[0,5],[-7,7],[14,5],[5,-5]].forEach(([x,z])=>{const c=box(2.2,1.4,1.1,'#a4a68f',x,.7,z);cover.push(c)});
 [-16,-12,-8,-4,4,8,12,16].forEach((x,i)=>{const g=actor(i%2?'#e56d57':'#52aaa1');g.position.set(x,0, i%2?14:-14);guards.push(g)});
 const gang=gangs[index];targets=[];for(let i=0;i<3;i++){const t=actor(i===0?gang.theme:'#c1a16d');t.position.set(-12+i*12,0,16-(i*2));targets.push(t)}
 targets[0].userData={target:true,name:gang.target,clue:gang.clue};targets[1].userData={name:'Suspeito 01',clue:'Sem pista'};targets[2].userData={name:'Suspeito 02',clue:'Sem pista'};
 player=actor('#f1c75b',.95);player.position.set(0,0,-18);player.userData.speed=6;
 extracted=false;eliminated=false;detect=0;disguise=0;gameOver=false;renderHUD(gang);animate();
}
function renderHUD(gang){ui(`<div class="ui"><div class="hud"><div class="objectives"><b>OBJETIVOS</b><br>1. Encontre ${gang.target}<br>2. Elimine o alvo<br>3. Vá ao ponto amarelo</div><div class="alertBox"><b>SUSPEITA</b><div class="bar"><div id="det"></div></div><span id="state">Desapercebido</span></div></div><div class="crosshair"></div><div class="toast" id="toast"></div><div class="touchMove" id="touch"><div class="stick" id="stick"></div></div><div class="actions"><button class="btn" id="run">CORRER</button><button class="btn" id="cloak">DISFARCE</button><button class="btn" id="hit">ELIMINAR</button><button class="btn" id="extract">SAIR</button></div></div>`);document.querySelector('#cloak').onclick=()=>{disguise=disguise?0:1;toast(disguise?'Disfarce: Segurança ativo':'Disfarce removido')};document.querySelector('#hit').onclick=attack;document.querySelector('#extract').onclick=tryExtract;
 setupTouch();}
function toast(t){const e=document.querySelector('#toast');if(!e)return;e.textContent=t;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),1400)}
function setupTouch(){const touch=document.querySelector('#touch'),stickEl=document.querySelector('#stick');if(!touch)return;touch.addEventListener('pointerdown',e=>{drag=true;touch.setPointerCapture(e.pointerId);touchMove(e)});touch.addEventListener('pointermove',e=>{if(drag)touchMove(e)});touch.addEventListener('pointerup',()=>{drag=false;stick.x=stick.y=0;stickEl.style.transform='translate(0,0)'});function touchMove(e){const r=touch.getBoundingRect();const x=e.clientX-(r.left+r.width/2),y=e.clientY-(r.top+r.height/2);const len=Math.hypot(x,y)||1,n=Math.min(43,len);stick.x=x/len*n/43;stick.y=y/len*n/43;stickEl.style.transform=`translate(${x/len*n}px,${y/len*n}px)`}}

function attack(){if(!eliminated){let nearest=null,d=2.1;targets.forEach(t=>{const q=t.position.distanceTo(player.position);if(q<d){d=q;nearest=t}});if(nearest){eliminated=nearest.userData.target;nearest.visible=false;toast(eliminated?'Alvo eliminado — siga à saída':'Suspeito eliminado — missão inválida');detect+=25}else toast('Aproxime-se do suspeito') } }
function tryExtract(){if(player.position.distanceTo(new THREE.Vector3(18,0,18))<3){if(eliminated){win()}else toast('Elimine o alvo antes de sair')}else toast('Vá até o ponto amarelo')}
function win(){if(gameOver)return;gameOver=true;mode='result';save.merces+=500;save.prestige=Math.min(5,save.prestige+1);if(!save.completed.includes(gangs[mission].name))save.completed.push(gangs[mission].name);localStorage.setItem('sombra-save',JSON.stringify(save));result(true)}
function fail(){if(gameOver)return;gameOver=true;mode='result';result(false)}
function result(ok){ui(`<div class="screen"><div class="panel"><h2>${ok?'OPERAÇÃO CONCLUÍDA':'OPERAÇÃO FRACASSADA'}</h2><p>${ok?'+500 merces · Prestígio aumentado':'A detecção chegou ao limite ou o alvo foi perdido.'}</p><div class="btnRow"><button class="btn" id="again">REPETIR MISSÃO</button><button class="btn secondary" id="base">BASE</button></div></div></div>`);document.querySelector('#again').onclick=()=>missionStart(mission);document.querySelector('#base').onclick=safehouse}

window.addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==='e')disguise=disguise?0:1;if(e.key.toLowerCase()==='f')attack();if(e.key.toLowerCase()==='shift')player&&(()=>{})()});window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
function animate(){requestAnimationFrame(animate);if(!renderer||mode!=='mission'||gameOver)return;const dt=Math.min(clock.getDelta(),.05);update(dt);renderer.render(scene,camera)}
function update(dt){if(!player)return;const forward=(keys.w?1:0)-(keys.s?1:0)-(stick.y||0);const right=(keys.d?1:0)-(keys.a?1:0)+(stick.x||0);const len=Math.hypot(forward,right)||1;const speed=(keys.shift||keys.r)?7:4;const move=new THREE.Vector3(right/len,0,-forward/len);if(len>1){player.position.addScaledVector(move,speed*dt)}world.forEach(o=>{if(o.geometry&&o!==player&&o.position&&player.position.distanceTo(o.position)<1.2&&o.geometry.parameters?.width<3){} });player.position.x=THREE.MathUtils.clamp(player.position.x,-19,19);player.position.z=THREE.MathUtils.clamp(player.position.z,-19,19);
 let seen=false;for(const g of guards){const d=g.position.distanceTo(player.position);g.lookAt(player.position.x,g.position.y,player.position.z);if(d<7){seen=true;detect+=dt*(disguise?2:9)}}detect=THREE.MathUtils.clamp(detect-dt*(seen?0:4),0,100);const det=document.querySelector('#det');if(det){det.style.width=detect+'%';det.style.background=detect>70?'#e56d57':detect>35?'#f1c75b':'#57c7a5';const state=document.querySelector('#state');state.textContent=detect>70?'COMBATE':detect>45?'Investigando':detect>15?'Suspeito':'Desapercebido'}if(detect>=100)fail();
 const target=player.position.clone().add(new THREE.Vector3(0,3,7));camera.position.lerp(target,.08);camera.lookAt(player.position.x,1,player.position.z);const floorMarker=scene.children.find(o=>o.userData.marker); }

init3D();menu();
