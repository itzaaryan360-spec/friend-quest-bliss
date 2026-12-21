// 36 x 48 base sprite, rendered at 54 x 72 with feet anchored to the collision box. Pixel runs are compiled once, outside the animation loop.
const palette: Record<string,string> = {
  k:'#211622',d:'#37202d',b:'#55313b',h:'#784448',l:'#ae6b5c',
  s:'#ffbc7e',t:'#dc794f',p:'#ff8279',w:'#fff8df',e:'#8e4221',a:'#fca737',
  n:'#13121c',g:'#2a2833',v:'#46404b',o:'#49482b',m:'#79773e',y:'#aaa459',
};
function layer(rows:string[]) {
  const runs: [string,number,number,number][] = [];
  rows.forEach((row,y)=>{
    for(let x=0;x<row.length;){
      const c=row[x];
      let end=x+1;
      while(row[end]===c) end++;
      if(c!=='.') runs.push([palette[c],x,y,end-x]);
      x=end;
    }
  });
  return (ctx:CanvasRenderingContext2D,x:number,y:number)=>{
    for(const [color,left,top,width] of runs){
      ctx.fillStyle=color;
      ctx.fillRect(x+left,y+top,width,1);
    }
  };
}

const head=layer([
'...........kkkkkkkkkkkk',
'........kkkbbbbbbbhhhhhkkk',
'......kkbbhhhhhhhhhhbbbhhbkk',
'.....kdbbhhbbbhhhbbbhhhhhbbbk',
'....kdbbhbbbbhbbbhhbbbblhhbbbk',
'...kdbhhlhbbhbbbhhbbbblhhbbbbdk',
'..kdbhlhhbbhbbbhhbbbhhhbbbbbbdk',
'..kdbbhbbbhbbbhhbbbbhbbdbbbhbddk',
'.kdbbbbbbhbbbhhbbbbbbddbbdbbhbdk',
'.kdbbbbdhbbbhbbdbbbdddbbddbbhbdk',
'kdbbbddbbbbbbddbbddktdbdkkdbbbdk',
'kdbbddbbbdbddbbddkttkdktsstkbddk',
'kdbddbbbdkddbbdkttsskktssssskddk',
'kdddbbbdkddbdktsssssssssssssskk',
'kdddbbdkdddktskkkssssssskkksstk',
'.kddbbdkddktssssssssssssssssssk',
'.kdddbdkddtsssssssssssssssssssk',
'.kdbddkddtssssssssssssssssssssk',
'kdbbdktkksssssssssssssssssssssk',
'kdbdktsstkssssssssssssssssssssk',
'kdddkttsskssssssssssssssssssssk',
'kddbdktttkssssssssssssssssssssk',
'.kdbbdkkktssppppssssssssssppppk',
'.kddbbddktsssppssssssssssssppk',
'..kdddbddkssssssssskssskssssk',
'..kdddbbddkttssssssskkkssstk',
'...kdddddddktttsssssssssttk',
'....kdddddddkkkttttttttkkk',
'......kkkkkkkkkkkkkkkkk'
]);
const eye=layer(['kkkkkk','kwwkkk','kwwkkk','kkkeek','keeewk','kaaaak','.kkkk.']);
const closed=layer(['.kkkk.','kk..kk']);
const hair=layer([
'.....kdbbddddddddddddddk',
'....kdbbdddddddddddddddk',
'...kdbbdddddddddddddddddk',
'..kdbbddddddddddddddddddk',
'.kdbbddddddddddddddddddddk',
'kdbbdddddbdddddddddddddddk',
'kdbddkddbbdddddddddddddddk',
'kddkkddbbdddddddddddddddk',
'kk.kddbbdddddddddddddddk',
'..kddbbdddkkddddddddddk',
'..kdbdddk...kkkkkkkkkk',
'..kddkkk',
'...kk'
]);
const shirt=layer([
'....kkkttttkkk',
'..kkgggkkkkgggkk',
'.kvgvggggggggggvk',
'kggggggggggggggggk',
'kggnggggggggggnggk',
'knnnggggggggggnnnk',
'ktsknvggggggggkstk',
'.ktsknnggggggkstk',
'..ktknnnnnnnnktk',
'...kkkkkkkkkkkk'
]);
const pants=layer(['.kmmmyymmmymmmk','.kommmmooommmmk','kymmmmoooommmmyk','kmmmmmokkommmmmk']);
const leg=layer(['kymmmmk','koooomk','kmyymok','kmmmook','kommmok','.koook.']);
const shoe=layer(['.knnggkk.','knnwwggwk','knnnnwwwk','kwwwwwwwk','.kkkkkkk.']);
// Small white chest print, kept on the integer pixel grid.

export function drawChibi(ctx:CanvasRenderingContext2D,x:number,y:number,
  frame:number,vx:number,vy:number,right:boolean,shooting:boolean) {
  const jump=Math.abs(vy)>0.01;
  const run=vx!==0 && !jump;
  const phase=Math.floor(frame/6)%4;
  const stride=jump ? 3 : run ? [0,3,0,-3][phase] : 0;
  const bob=run ? phase%2 : jump ? 0 : Math.floor(frame/42)%2;
  const swing=jump ? -2 : run ? Math.round(Math.sin(frame/5)*2)-2 : Math.round(Math.sin(frame/24));
  ctx.save();
  ctx.translate(Math.round(x)+18,Math.round(y)+48);
  ctx.scale(right?1.5:-1.5,1.5);
  ctx.translate(-18,-48);
  hair(ctx,2+swing,21+bob+(jump?-2:0));
  // Longer, layered locks behind the shoulders.
  const wave = Math.round(Math.sin(frame/(run?5:22))*2);
  for(let i=0;i<13;i++){
    const hx=2+swing+Math.round(Math.sin(i*.42+wave*.3)*2);
    const hy=27+i+bob;
    ctx.fillStyle=palette.k; ctx.fillRect(hx,hy,9-Math.floor(i/4),1);
    ctx.fillStyle=palette.b; ctx.fillRect(hx+1,hy,5-Math.floor(i/5),1);
    ctx.fillStyle=palette.h; ctx.fillRect(hx+2,hy,1,1);
  }
  for(const side of [-1,1]){
    const dx=side*stride;
    const lift=jump ? (side===1?4:2) : dx<0 ? 2 : 0;
    const left=side===1?19:10;
    leg(ctx,left+Math.trunc(dx/2),38-lift);
    shoe(ctx,left-1+dx,43-lift);
  }
  pants(ctx,10,35);
  shirt(ctx,9,27+bob);
  // Cargo pockets and seam highlights.
  for(const side of [-1,1]){
    const left=side===1?19:10, dx=side*stride;
    const lift=jump?(side===1?4:2):dx<0?2:0;
    ctx.fillStyle=palette.o;ctx.fillRect(left+Math.trunc(dx/2)+1,39-lift,5,3);
    ctx.fillStyle=palette.y;ctx.fillRect(left+Math.trunc(dx/2)+1,39-lift,5,1);
  }
  ctx.fillStyle=palette.w;
  ctx.fillRect(15,30+bob,2,2);ctx.fillRect(19,30+bob,2,2);
  ctx.fillRect(15,32+bob,6,1);ctx.fillRect(16,33+bob,4,1);ctx.fillRect(17,34+bob,2,1);
  if(shooting){
    ctx.fillStyle=palette.k;
    ctx.fillRect(24,30+bob,9,5);
    ctx.fillStyle=palette.s;
    ctx.fillRect(26,31+bob,6,3);
    ctx.fillStyle=palette.t;
    ctx.fillRect(26,33+bob,5,1);
    ctx.fillStyle=palette.v;
    ctx.fillRect(24,31+bob,2,3);
  }
  const top=shooting ? 0 : bob;
  head(ctx,2,top);
  const blink=frame%210<7 && !jump;
  const eyes=blink?closed:eye;
  eyes(ctx,15,top+(blink?19:15));
  eyes(ctx,26,top+(blink?19:15));
  ctx.restore();
}
