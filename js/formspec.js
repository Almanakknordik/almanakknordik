// «Form»-brytere (5.12.2026, inspirert av patturn.studio): to brytere per motiv. Standard = naturens valg (samme bilde som før).
// Brukes av konfiguratorene (js/form.js), tegnekoden og workeren (grenser ved bestilling). Samme fil i js/ og worker/src/.
export const FORM={
  fullmaaner:[{id:'f1',label:'Moon size',min:10,max:26,step:1,def:17,unit:'',help:'The size of each full moon. Its height still shows how high it stood at midnight.'},
             {id:'f2',label:'Line weight',min:.4,max:2.5,step:.05,def:1,unit:'×',help:'The thin stems from the horizon to each moon.'}],
  natten:   [{id:'f1',label:'Moon size',min:140,max:230,step:1,def:200,unit:'',help:'The size of the big moon. Its phase is the one that night.'},
             {id:'f2',label:'Nights either side',min:3,max:14,step:1,def:14,unit:'',help:'How many of the nights before and after are shown in the row below.'}],
  dagen:    [{id:'f1',label:'Sun size',min:10,max:26,step:1,def:17,unit:'',help:'The size of the sun at your moment.'},
             {id:'f2',label:'Line weight',min:.5,max:2.5,step:.05,def:1,unit:'×',help:'The paths of the sun and the moon across the sky.'}],
  solensbuer:[{id:'f1',label:'An arc every',min:2,max:14,step:1,def:7,unit:'days',help:'Fewer days between the arcs gives a denser web of the sun’s paths.'},
             {id:'f2',label:'Line weight',min:.5,max:2.5,step:.05,def:1,unit:'×',help:'From hairlines to bold arcs.'}],
  vindblomst:[{id:'f1',label:'Petal width',min:.6,max:1.4,step:.05,def:1,unit:'×',help:'The length of each petal is still the wind. This sets how wide they are.'},
             {id:'f2',label:'Petal outline',min:0,max:2,step:.05,def:1,unit:'×',help:'The dark line around each petal, from none to bold.'}],
  solspiral:[{id:'f1',label:'Seed size',min:.6,max:1.6,step:.05,def:1,unit:'×',help:'Each seed already grows with that day’s daylight. This sets how large they all are.'},
             {id:'f2',label:'Turn',min:0,max:359,step:1,def:0,unit:'°',help:'Turns the whole spiral. The seeds keep their golden angle and their order.'}],
  lyskart:  [{id:'f1',label:'A line for every',min:2,max:10,step:1,def:5,unit:'° of sun height',help:'Fewer degrees between the lines gives a denser map of the light.'},
             {id:'f2',label:'Line weight',min:.5,max:2,step:.05,def:1,unit:'×',help:'From hairlines to bold contours.'}],
  tidevann: [{id:'f1',label:'Open centre',min:60,max:240,step:1,def:150,unit:'',help:'How much calm water sits in the middle of the ring.'},
             {id:'f2',label:'Stroke',min:.5,max:2,step:.05,def:1,unit:'×',help:'The width of each day’s line from low to high water.'}],
  snokrystall:[{id:'f1',label:'Ice grain',min:.3,max:.9,step:.01,def:.55,unit:'',help:'The size of each grain of ice. The crystal itself is grown from that day’s temperature.'},
             {id:'f2',label:'Turn',min:0,max:59,step:1,def:0,unit:'°',help:'Turns the crystal. Its six arms stay as they grew.'}],
  halo:     [{id:'f1',label:'Zoom',min:0,max:100,step:1,def:27,unit:'',help:'Far left shows the whole halo with sky around it. Slide right to come close to the sun, and the frame starts to crop the rings.'},
             {id:'f2',label:'Strength',min:.5,max:1.8,step:.05,def:1,unit:'×',help:'From a faint halo to a strong one. The rings stay where the ice puts them.'}],
};
export const formVal=(p,id,v)=>{const f=(FORM[p]||[]).find(x=>x.id===id); if(!f) return null; const x=Number(v); return Number.isFinite(x)&&v!==''&&v!=null?Math.min(f.max,Math.max(f.min,x)):f.def;};

