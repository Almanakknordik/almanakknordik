// Månefase, lavpresisjon etter Meeus kap. 47/48 (feil < ~0,3° i elongasjon => faser på timen).
const D2R=Math.PI/180, norm=a=>((a%360)+360)%360;
export function moonState(ms){
  const jd=ms/864e5+2440587.5, T=(jd-2451545)/36525;
  const Lp=norm(218.3164477+481267.88123421*T), D=norm(297.8501921+445267.1114034*T),
        M=norm(357.5291092+35999.0502909*T), Mp=norm(134.9633964+477198.8675055*T), F=norm(93.2720950+483202.0175233*T);
  const s=(a)=>Math.sin(a*D2R);
  const lonMoon=Lp+6.288774*s(Mp)+1.274027*s(2*D-Mp)+0.658314*s(2*D)+0.213618*s(2*Mp)-0.185116*s(M)-0.114332*s(2*F)
    +0.058793*s(2*D-2*Mp)+0.057066*s(2*D-M-Mp)+0.053322*s(2*D+Mp)+0.045758*s(2*D-M)-0.040923*s(M-Mp)-0.034720*s(D)-0.030383*s(M+Mp);
  const L0=norm(280.46646+36000.76983*T), C=(1.914602-0.004817*T)*s(M)+0.019993*s(2*M)+0.000289*s(3*M);
  const lonSun=L0+C;
  const elong=norm(lonMoon-lonSun);              // 0 = ny, 180 = full
  const illum=(1-Math.cos(elong*D2R))/2;
  return {elong, illum, waxing: elong<180, age: elong/360*29.530588853};
}
// Fasenavn på norsk
export function phaseName(e){
  if(e<8||e>352) return 'Nymåne'; if(e<84) return 'Voksende månesigd'; if(e<96) return 'Første kvarter';
  if(e<168) return 'Voksende måne'; if(e<=192) return 'Fullmåne'; if(e<264) return 'Avtagende måne';
  if(e<276) return 'Siste kvarter'; return 'Avtagende månesigd';
}
// SVG av månen: mørk skive + opplyst del. Nordlig halvkule: voksende lyser på høyre side.
export function moonSvg(cx,cy,r,elong,{lit='#efe9dc',dark='#22303a',stroke='none'}={}){
  const k=Math.cos(elong*D2R);                    // 1 ny, -1 full
  const rx=Math.abs(k)*r, waxing=elong<180;
  const top=`${cx},${cy-r}`, bot=`${cx},${cy+r}`;
  // opplyst halvdel (høyre ved voksende) + terminator-ellipse
  const outerSweep=waxing?1:0;
  const termSweep = waxing ? (k>0?0:1) : (k>0?1:0);
  const lp=`M${top} A${r},${r} 0 0 ${outerSweep} ${bot} A${rx.toFixed(2)},${r} 0 0 ${termSweep} ${top} Z`;
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${dark}" stroke="${stroke}"/>`+(elong>1&&elong<359?`<path d="${lp}" fill="${lit}"/>`:'');
}
// Månens høyde over horisonten (grader) sett fra lat/lon, med omtrentlig parallakse. Nøyaktighet ~0,5°.
export function moonAlt(ms, lat, lon){
  const jd=ms/864e5+2440587.5, T=(jd-2451545)/36525, s=a=>Math.sin(a*D2R);
  const Lp=norm(218.3164477+481267.88123421*T), D=norm(297.8501921+445267.1114034*T),
        M=norm(357.5291092+35999.0502909*T), Mp=norm(134.9633964+477198.8675055*T), F=norm(93.2720950+483202.0175233*T);
  const lam=(Lp+6.288774*s(Mp)+1.274027*s(2*D-Mp)+0.658314*s(2*D)+0.213618*s(2*Mp)-0.185116*s(M)-0.114332*s(2*F)
    +0.058793*s(2*D-2*Mp)+0.057066*s(2*D-M-Mp)+0.053322*s(2*D+Mp)+0.045758*s(2*D-M)-0.040923*s(M-Mp)-0.034720*s(D)-0.030383*s(M+Mp))*D2R;
  const bet=(5.128122*s(F)+0.280602*s(Mp+F)+0.277693*s(Mp-F)+0.173237*s(2*D-F)+0.055413*s(2*D+F-Mp)
    +0.046271*s(2*D-F-Mp)+0.032573*s(2*D+F)+0.017198*s(2*Mp+F))*D2R;
  const eps=(23.439291-0.0130042*T)*D2R;
  const ra=Math.atan2(Math.sin(lam)*Math.cos(eps)-Math.tan(bet)*Math.sin(eps),Math.cos(lam));
  const dec=Math.asin(Math.sin(bet)*Math.cos(eps)+Math.cos(bet)*Math.sin(eps)*Math.sin(lam));
  const H=(280.46061837+360.98564736629*(jd-2451545)+lon)*D2R-ra, phi=lat*D2R;
  const alt=Math.asin(Math.sin(phi)*Math.sin(dec)+Math.cos(phi)*Math.cos(dec)*Math.cos(H))/D2R;
  return alt-0.95*Math.cos(alt*D2R);
}
// Månens høyde og asimut (grader, asimut fra nord mot øst), samme formler som moonAlt. Brukt av «Your Halo» (6.12.2026).
export function moonAltAz(ms, lat, lon){
  const jd=ms/864e5+2440587.5, T=(jd-2451545)/36525, s=a=>Math.sin(a*D2R);
  const Lp=norm(218.3164477+481267.88123421*T), D=norm(297.8501921+445267.1114034*T),
        M=norm(357.5291092+35999.0502909*T), Mp=norm(134.9633964+477198.8675055*T), F=norm(93.2720950+483202.0175233*T);
  const lam=(Lp+6.288774*s(Mp)+1.274027*s(2*D-Mp)+0.658314*s(2*D)+0.213618*s(2*Mp)-0.185116*s(M)-0.114332*s(2*F)
    +0.058793*s(2*D-2*Mp)+0.057066*s(2*D-M-Mp)+0.053322*s(2*D+Mp)+0.045758*s(2*D-M)-0.040923*s(M-Mp)-0.034720*s(D)-0.030383*s(M+Mp))*D2R;
  const bet=(5.128122*s(F)+0.280602*s(Mp+F)+0.277693*s(Mp-F)+0.173237*s(2*D-F)+0.055413*s(2*D+F-Mp)
    +0.046271*s(2*D-F-Mp)+0.032573*s(2*D+F)+0.017198*s(2*Mp+F))*D2R;
  const eps=(23.439291-0.0130042*T)*D2R;
  const ra=Math.atan2(Math.sin(lam)*Math.cos(eps)-Math.tan(bet)*Math.sin(eps),Math.cos(lam));
  const dec=Math.asin(Math.sin(bet)*Math.cos(eps)+Math.cos(bet)*Math.sin(eps)*Math.sin(lam));
  const H=(280.46061837+360.98564736629*(jd-2451545)+lon)*D2R-ra, phi=lat*D2R;
  const alt=Math.asin(Math.sin(phi)*Math.sin(dec)+Math.cos(phi)*Math.cos(dec)*Math.cos(H))/D2R;
  const az=(Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(phi)-Math.tan(dec)*Math.cos(phi))/D2R+180+360)%360;
  return {alt:alt-0.95*Math.cos(alt*D2R), az};
}
