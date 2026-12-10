// Coordinates and orbital timing match vice-3d/cyberverse-orbit.html.
const cyberverseSilhouette = new Path2D();
cyberverseSilhouette.ellipse(445, 320, 334, 311, 0, 0, Math.PI * 2);
cyberverseSilhouette.moveTo(183, 485);
cyberverseSilhouette.lineTo(726, 485);
cyberverseSilhouette.lineTo(782, 558);
cyberverseSilhouette.lineTo(847, 686);
cyberverseSilhouette.lineTo(777, 701);
cyberverseSilhouette.lineTo(731, 777);
cyberverseSilhouette.lineTo(694, 858);
cyberverseSilhouette.lineTo(633, 837);
cyberverseSilhouette.lineTo(593, 790);
cyberverseSilhouette.lineTo(501, 834);
cyberverseSilhouette.lineTo(453, 888);
cyberverseSilhouette.lineTo(407, 836);
cyberverseSilhouette.lineTo(305, 795);
cyberverseSilhouette.lineTo(245, 854);
cyberverseSilhouette.lineTo(189, 839);
cyberverseSilhouette.lineTo(163, 743);
cyberverseSilhouette.lineTo(102, 713);
cyberverseSilhouette.lineTo(42, 688);
cyberverseSilhouette.lineTo(109, 554);
cyberverseSilhouette.closePath();

const cyberverseCollectionSilhouette=new Path2D();
cyberverseCollectionSilhouette.ellipse(450,360,347,340,0,0,Math.PI*2);
cyberverseCollectionSilhouette.moveTo(177,535);
cyberverseCollectionSilhouette.lineTo(723,535);
cyberverseCollectionSilhouette.lineTo(795,684);
cyberverseCollectionSilhouette.lineTo(748,776);
cyberverseCollectionSilhouette.lineTo(625,850);
cyberverseCollectionSilhouette.lineTo(450,883);
cyberverseCollectionSilhouette.lineTo(275,850);
cyberverseCollectionSilhouette.lineTo(152,776);
cyberverseCollectionSilhouette.lineTo(105,684);
cyberverseCollectionSilhouette.closePath();

function cyberverseOrbitPoint(angle) {
 const x=Math.cos(angle);
 return [450+405*x,320+145*Math.sin(angle)+65*x];
}

function drawCyberverseRing(g,seconds,front,highlight,color) {
 const half=Math.PI/12;
 for(let i=0;i<24;i++){
  const angle=seconds*.48+i*half;
  if((Math.sin(angle+.095)>=0)!==front)continue;
  const [x,y]=cyberverseOrbitPoint(angle);
  const [nextX,nextY]=cyberverseOrbitPoint(angle+.19);
  const length=Math.hypot(nextX-x,nextY-y);
  g.save();g.translate(x,y);g.rotate(Math.atan2(nextY-y,nextX-x));
  const metal=g.createLinearGradient(0,-12,0,12);
  metal.addColorStop(0,'#b6a2db');
  metal.addColorStop(.25,'#55446e');
  metal.addColorStop(.65,'#211b35');
  metal.addColorStop(1,'#78628f');
  g.beginPath();
  g.moveTo(-3,-8);g.lineTo(length-3,-12);g.lineTo(length+2,0);
  g.lineTo(length-4,12);g.lineTo(0,9);g.closePath();
  g.fillStyle=metal;g.fill();g.strokeStyle=color?color+'ba':'#dcaaff';g.lineWidth=1;g.stroke();
  g.shadowColor=color||'#ed35ff';g.shadowBlur=5;
  g.strokeStyle=color||'#f27bff';g.lineWidth=highlight;
  g.beginPath();g.moveTo(3,5);g.lineTo(length-5,5);g.stroke();
  g.shadowBlur=0;
  if(i%3===0){
   g.beginPath();g.moveTo(length*.25,-9);g.lineTo(length*.5,-24);g.lineTo(length*.8,-9);g.closePath();
   g.fillStyle='#77618f';g.fill();g.strokeStyle=color||'#e8aaff';g.lineWidth=1;g.stroke();
  }
  g.restore();
 }
}

function drawCyberverseHq(g,sprite,x,y,size,seconds,color=null) {
 g.save();g.translate(x-size*.5,y-size*.5);g.scale(size/900,size/900);
 const highlight=Math.max(3,720/size);
 g.save();g.globalAlpha=.72;drawCyberverseRing(g,seconds,false,highlight,color);g.restore();
 g.save();
 g.clip(color?cyberverseCollectionSilhouette:cyberverseSilhouette);
 if(color)g.globalCompositeOperation='screen';
 g.drawImage(sprite,0,0,900,900);
 g.restore();
 drawCyberverseRing(g,seconds,true,highlight,color);
 g.restore();
}
