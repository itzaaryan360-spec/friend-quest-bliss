// Smooth vector chibi, drawn at 64 x 80 logical pixels, feet anchored to original hitbox.
export function drawChibi(ctx:CanvasRenderingContext2D,x:number,y:number,frame:number,vx:number,vy:number,right:boolean,shooting:boolean) {
 const jump=Math.abs(vy)>.01, run=!!vx&&!jump, t=frame/5, stride=run?Math.sin(t)*8:jump?5:0, bob=run?Math.abs(Math.sin(t))*2:Math.sin(frame/24)*.7;
 ctx.save();ctx.translate(x+18,y+48);ctx.scale(right?1:-1,1);ctx.translate(-32,-80-bob);
 const path=(d:string,fill:string,stroke='#30212b',width=1.5)=>{const p=new Path2D(d);ctx.fillStyle=fill;ctx.fill(p);if(width){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.lineJoin='round';ctx.stroke(p)}};
 const oval=(a:number,b:number,rx:number,ry:number,color:string)=>{ctx.beginPath();ctx.ellipse(a,b,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()};
 const hair=ctx.createLinearGradient(5,0,55,55);hair.addColorStop(0,'#795044');hair.addColorStop(.5,'#39252d');hair.addColorStop(1,'#211923');
 const wave=Math.sin(frame/(run?5:20))*2;
 const back=new Path2D(`M32 3 C10 -1 3 15 7 30 Q2 42 ${5+wave} 55 Q13 52 17 58 Q24 53 31 49 Q45 61 55 49 Q49 40 56 27 C61 9 46 1 32 3Z`);ctx.fillStyle=hair;ctx.fill(back);ctx.strokeStyle='#30212b';ctx.lineWidth=1.6;ctx.stroke(back);
 for(const side of [-1,1]){ctx.save();ctx.translate(side===-1?24:40,57);ctx.rotate(side*stride*.035);path('M-7 0 L7 0 L8 16 Q3 20 -7 17Z','#77794d');path('M-7 5 L0 5 L0 12 L-7 12Z','#62643e','#45472e',.8);path('M-7 16 L6 16 Q13 18 12 22 L-9 22 Q-11 19 -7 16Z','#272631');path('M-9 20 L12 20 L12 23 L-9 23Z','#f4eee0','#30212b',.8);ctx.restore()}
 path('M22 48 L42 48 L45 61 Q32 65 19 61Z','#85865a');
 for(const side of [-1,1]){ctx.save();ctx.translate(side===-1?19:45,43);ctx.rotate(shooting&&side===1?-1.4:side*stride*.035);path('M-4 0 Q-7 5 -4 15 Q0 19 4 14 L4 2Z','#efaa83');path('M-5 -1 L5 -1 L5 7 L-6 7Z','#292733');ctx.restore()}
 path('M22 37 Q32 34 42 37 L46 53 Q33 58 18 53Z','#292733');path('M27 44 Q29 41 32 44 Q35 41 37 44 Q37 47 32 50 Q27 47 27 44Z','#fff5e7','',0);
 path('M15 16 Q32 4 49 17 L49 29 Q47 40 33 42 Q17 41 14 29Z','#f5b58e');
 oval(15,28,3,4,'#e9a17e');oval(48,28,3,4,'#e9a17e');oval(15,32,1.4,1.7,'#e9c16c');
 const fringe=new Path2D('M10 29 C3 14 14 2 29 2 C47 -1 58 10 54 27 Q47 19 43 12 Q34 22 22 21 Q17 26 10 29Z');ctx.fillStyle=hair;ctx.fill(fringe);ctx.strokeStyle='#30212b';ctx.stroke(fringe);
 path('M12 19 Q18 5 34 6 Q23 9 17 19Z','#a16b53','',0);path('M37 5 Q49 8 51 18 Q46 11 40 10Z','#865744','',0);
 for(const a of [25,42]){if(frame%210<7){path(`M${a-4} 28 Q${a} 25 ${a+4} 28 L${a+4} 29 Q${a} 27 ${a-4} 29Z`,'#34242b','',0)}else{oval(a,28,5.2,6.4,'#38252c');oval(a+.4,29,3.7,4.5,'#85503a');oval(a-1.3,25.7,1.8,2.1,'#fff9ed');oval(a+2,30.5,.9,1,'#fff9ed')}}
 oval(19,34,3.3,1.6,'#ee8e87');oval(46,34,3.3,1.6,'#ee8e87');path('M29 35 Q33 39 37 35 Q33 37 29 35Z','#994c4c','',0);
 ctx.restore();
}
