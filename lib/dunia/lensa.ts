// Kamera: gambar HDR, hamburan cahaya di udara, lalu kabur gerak.
import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

const VERT = "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }";
const IGN = "float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }";
const DUNIA = "vec3 dunia(vec2 uv,float d){ vec4 p=uBalik*vec4(vec3(uv,d)*2.-1.,1.); return p.xyz/p.w; }";
// Fase hamburan: Rayleigh untuk molekul udara, Henyey-Greenstein untuk debu halus (Mie)
export const FASE = "float fRay(float c){ return .0596831*(1.+c*c); } float fMie(float c,float g){ float k=1.+g*g-2.*g*c; return .0795775*(1.-g*g)/(k*sqrt(k)); }";

export function buatLensa(renderer: THREE.WebGLRenderer, lampu: THREE.DirectionalLight, kecil: boolean) {
  const utama = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
  const kabut = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
  const uBalik = { value: new THREE.Matrix4() }, uKam = { value: new THREE.Vector3() }, uArah = { value: new THREE.Vector3() };
  const hambur = new THREE.ShaderMaterial({
    defines: { LANGKAH: kecil ? 8 : 12 }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: VERT,
    uniforms: { tDalam: { value: utama.depthTexture }, tBayang: { value: null }, uBalik, uKam, uArah, uMatriks: { value: lampu.shadow.matrix }, uSurya: { value: new THREE.Color() }, uLangit: { value: new THREE.Color("#a9bfd0").multiplyScalar(0.06) }, uWaktu: { value: 0 }, uRapat: { value: 0.0004375 } },
    fragmentShader: `precision highp sampler2DShadow; varying vec2 vUv; uniform sampler2D tDalam; uniform sampler2DShadow tBayang; uniform mat4 uBalik,uMatriks; uniform vec3 uKam,uArah,uSurya,uLangit; uniform float uWaktu,uRapat;
${IGN} ${DUNIA} ${FASE}
float sinar(vec3 p){ vec3 s=(uMatriks*vec4(p,1.)).xyz; if(any(lessThan(s,vec3(0.)))||any(greaterThan(s,vec3(1.)))) return 0.; return texture(tBayang,vec3(s.xy,s.z-.001)); }
void main(){
  vec3 P=dunia(vUv,texture2D(tDalam,vUv).x), r=P-uKam; float L=min(length(r),1100.); r=normalize(r);
  float awal=min(90.,L*.5), ds=(L-awal)/float(LANGKAH), c=dot(r,uArah);
  const vec3 bRay=vec3(.32,.56,1.)*.42, bMie=vec3(.95,.86,.70); vec3 S=uSurya*(bRay*fRay(c)+bMie*fMie(c,.48)), T=vec3(1.), I=vec3(0.);
  float t=awal+ds*ign(gl_FragCoord.xy);
  for(int i=0;i<LANGKAH;i++){ vec3 p=uKam+r*t; float d=uRapat*(1.+.3*sin(p.x*.021+uWaktu*.09+sin(p.y*.017-uWaktu*.05)*2.)*sin(p.z*.019-uWaktu*.07))*exp(-max(p.y,0.)*.0012);
    vec3 redup=exp(-(bRay+bMie)*d*ds); I+=T*(S*sinar(p)+uLangit*(bRay+bMie)*.6)*d*ds; T*=redup; t+=ds; }
  gl_FragColor=vec4(I,dot(T,vec3(.3333)));
}` });
  const uGerak = { uVPLalu: { value: new THREE.Matrix4() }, uVP: { value: new THREE.Matrix4() }, uBola: { value: new THREE.Vector4() }, uBolaD: { value: new THREE.Matrix4() }, uKeQumies: { value: new THREE.Matrix4() }, uKepalaD: { value: new THREE.Matrix4() }, uKakiD: { value: new THREE.Matrix4() }, uUjung: { value: new THREE.Vector3() }, uSiku: { value: new THREE.Vector3() } };
  const susun = new THREE.ShaderMaterial({
    defines: { CUPLIK: kecil ? 7 : 13 }, depthTest: false, depthWrite: false, vertexShader: VERT,
    uniforms: { tWarna: { value: utama.texture }, tDalam: { value: utama.depthTexture }, tKabut: { value: kabut.texture }, uBalik, uPiksel: { value: new THREE.Vector2() }, uKuat: { value: 0.5 }, uRana: { value: 1 }, ...uGerak },
    fragmentShader: `varying vec2 vUv; uniform sampler2D tWarna,tDalam,tKabut; uniform mat4 uBalik,uVPLalu,uVP,uBolaD,uKeQumies,uKepalaD,uKakiD; uniform vec4 uBola; uniform vec3 uUjung,uSiku; uniform vec2 uPiksel; uniform float uKuat;
${IGN} ${DUNIA}
vec2 layar(mat4 m,vec3 p){ vec4 c=m*vec4(p,1.); return c.xy/c.w*.5+.5; }
// Posisi titik ini pada gambar sebelumnya, menurut benda yang membawanya
vec3 lalu(vec3 P){
  if(distance(P,uBola.xyz)<uBola.w*1.12) return (uBolaD*vec4(P,1.)).xyz;
  vec3 q=(uKeQumies*vec4(P,1.)).xyz; vec3 pangkal=uSiku, s=uUjung-pangkal; float k=clamp(dot(q-pangkal,s)/dot(s,s),0.,1.);
  if(length(q-pangkal-s*k)<7.5&&k>.25) return mix(P,(uKakiD*vec4(P,1.)).xyz,smoothstep(.25,.5,k));
  if(q.y>56.&&length(q.xz-vec2(0.,8.))<36.) return mix(P,(uKepalaD*vec4(P,1.)).xyz,smoothstep(56.,66.,q.y));
  return P;
}
void main(){
  float d=texture2D(tDalam,vUv).x; vec3 P=dunia(vUv,d); vec2 v=vUv-layar(uVPLalu,lalu(P));
  // Bola yang melaju juga mengaburkan latar di jalurnya
  vec2 a=uPiksel.x/uPiksel.y*vec2(1.,0.)+vec2(0.,1.), b=layar(uVP,uBola.xyz), bv=b-layar(uVPLalu,(uBolaD*vec4(uBola.xyz,1.)).xyz); float bl=dot(bv*a,bv*a);
  if(bl>1e-7){ vec4 w=uVP*vec4(uBola.xyz,1.); float jr=uBola.w*3.732/w.w*.5; vec2 q=(vUv-b)*a; float k=clamp(dot(q,bv*a)/bl,-.5,.5); if(length(q-bv*a*k)<jr) v=bv; }
  v*=uKuat; float pj=length(v*uPiksel); v*=min(1.,.05*uPiksel.y/max(pj,1e-4)); vec3 c;
  if(pj>.6){ float j=ign(gl_FragCoord.xy)-.5; c=vec3(0.); for(int i=0;i<CUPLIK;i++) c+=texture2D(tWarna,vUv+v*((float(i)+.5+j)/float(CUPLIK)-.5)).rgb; c/=float(CUPLIK); }
  else c=texture2D(tWarna,vUv).rgb;
  // Kabut seperempat ukuran, dihaluskan mengikuti kedalaman
  vec4 K=vec4(0.); float W=0.; vec2 e=4./uPiksel; float z=1./(1.0001-d);
  for(int y=0;y<2;y++)for(int x=0;x<2;x++){ vec2 o=(vec2(x,y)*2.-1.)*e; float zz=1./(1.0001-texture2D(tDalam,vUv+o).x), w=exp(-abs(z-zz)/z*14.)+1e-3; K+=texture2D(tKabut,vUv+o)*w; W+=w; }
  K/=W; c=c*K.a+K.rgb;
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // Rona foto Qumies: warna agak redup dan bagian gelapnya sedikit terangkat
  float te=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722)); gl_FragColor.rgb=mix(vec3(te),gl_FragColor.rgb,.9)*.98+vec3(.012,.01,.011);
  gl_FragColor.rgb+=(ign(gl_FragCoord.xy+17.)-.5)/200.;
}` });
  const quad = new FullScreenQuad(), VP = new THREE.Matrix4(), balik = new THREE.Matrix4();
  const lama = { vp: new THREE.Matrix4(), bola: new THREE.Matrix4(), kepala: new THREE.Matrix4(), kaki: new THREE.Matrix4() }; let pertama = true;
  return {
    hambur: hambur.uniforms,
    ukuran(w: number, h: number) { utama.setSize(w, h); kabut.setSize(Math.ceil(w / 4), Math.ceil(h / 4)); susun.uniforms.uPiksel.value.set(w, h); },
    /** Lupakan gambar sebelumnya, supaya perpindahan kucing tidak terlihat kabur */
    segar() { pertama = true; },
    // Dipanggil sekali per gambar, setelah semua benda berada di tempat barunya
    gambar(scene: THREE.Scene, kamera: THREE.PerspectiveCamera, gerak: { bola: THREE.Object3D; jariBola: number; kepala: THREE.Object3D; grup: THREE.Object3D; kaki: THREE.Matrix4; siku: THREE.Vector3; ujung: THREE.Vector3 }, waktu: number, kuat: number) {
      renderer.setRenderTarget(utama); renderer.render(scene, kamera);
      VP.multiplyMatrices(kamera.projectionMatrix, kamera.matrixWorldInverse); uBalik.value.copy(VP).invert(); uKam.value.copy(kamera.position);
      uArah.value.copy(lampu.position).sub(lampu.target.position).normalize();
      const u = uGerak, sekarang = { vp: VP, bola: gerak.bola.matrixWorld, kepala: gerak.kepala.matrixWorld, kaki: gerak.kaki };
      if (pertama) { pertama = false; for (const k of ["vp", "bola", "kepala", "kaki"] as const) lama[k].copy(sekarang[k]); }
      u.uVP.value.copy(VP); u.uVPLalu.value.copy(lama.vp); u.uKeQumies.value.copy(gerak.grup.matrixWorld).invert(); u.uUjung.value.copy(gerak.ujung); u.uSiku.value.copy(gerak.siku);
      u.uBola.value.set(gerak.bola.position.x, gerak.bola.position.y, gerak.bola.position.z, gerak.jariBola);
      u.uBolaD.value.multiplyMatrices(lama.bola, balik.copy(sekarang.bola).invert()); u.uKepalaD.value.multiplyMatrices(lama.kepala, balik.copy(sekarang.kepala).invert()); u.uKakiD.value.multiplyMatrices(lama.kaki, balik.copy(sekarang.kaki).invert());
      for (const k of ["vp", "bola", "kepala", "kaki"] as const) lama[k].copy(sekarang[k]);
      hambur.uniforms.tBayang.value = lampu.shadow.map?.depthTexture ?? null; hambur.uniforms.uSurya.value.copy(lampu.color).multiplyScalar(lampu.intensity * 3.4); hambur.uniforms.uWaktu.value = waktu;
      renderer.setRenderTarget(kabut); quad.material = hambur; quad.render(renderer);
      susun.uniforms.uKuat.value = kuat; renderer.setRenderTarget(null); quad.material = susun; quad.render(renderer);
    },
    buang() { utama.depthTexture?.dispose(); utama.dispose(); kabut.dispose(); hambur.dispose(); susun.dispose(); quad.dispose(); },
  };
}
