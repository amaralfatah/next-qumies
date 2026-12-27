// Tekstur PBR (warna, normal, kekasaran, celah gelap) yang dihitung di GPU, tanpa berkas gambar.
import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

// Setiap bahan menulis T(p): tinggi permukaan dalam mm, dan W(p, t): warna linear + kekasaran. p dalam mm, berulang setiap uUkuran.
const DASAR = /* glsl */ `
precision highp float; varying vec2 vUv; uniform vec2 uUkuran; uniform int uJenis; uniform float uTeksel;
float acak(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float nz(vec2 x, vec2 s){ vec2 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); s=max(floor(s+.5),1.);
  #define A(o) acak(mod(i+o,s)+s.yx*.37)
  return mix(mix(A(vec2(0,0)),A(vec2(1,0)),f.x),mix(A(vec2(0,1)),A(vec2(1,1)),f.x),f.y); }
// Derau berulang: k = jumlah gelombang di satu ubin
float N(vec2 p, vec2 k){ return nz(p/uUkuran*k, k); }
vec3 srgb(vec3 c){ return pow(c, vec3(2.2)); }
`;
const UTAMA = /* glsl */ `
void main(){ vec2 p=vUv*uUkuran; float e=uTeksel, t=T(p);
  float dx=(T(p+vec2(e,0.))-T(p-vec2(e,0.)))/(2.*e), dy=(T(p+vec2(0.,e))-T(p-vec2(0.,e)))/(2.*e);
  if(uJenis==0) gl_FragColor=vec4(W(p,t).rgb,1.);
  else if(uJenis==1) gl_FragColor=vec4(normalize(vec3(-dx,-dy,1.))*.5+.5,1.);
  else { float r=e*5., k=(T(p+vec2(r,0.))+T(p-vec2(r,0.))+T(p+vec2(0.,r))+T(p-vec2(0.,r)))*.25; gl_FragColor=vec4(clamp(1.-(k-t)*1.6/r,.35,1.),W(p,t).a,0.,1.); }
}`;
const RESEP = {
  // Serat memanjang seperti taplak meja di foto
  meja: { u: [120, 80], g: `
float T(vec2 p){ float a=N(p,vec2(7.,230.)), b=N(p+3.,vec2(22.,440.)), c=N(p,vec2(300.,400.)); return a*.06+b*.045+c*.025; }
vec4 W(vec2 p,float t){ float a=N(p,vec2(7.,230.)), b=N(p+7.,vec2(24.,440.)), l=N(p+1.,vec2(3.,5.)); float s=smoothstep(.3,.95,a*.45+b*.55);
  vec3 c=mix(srgb(vec3(.20,.235,.285)),srgb(vec3(.50,.55,.62)),s*.56+.1); c*=.92+.16*l; return vec4(c,.60-.16*s+.1*l); }` },
  // Rumbai karpet
  karpet: { u: [36, 36], g: `
float T(vec2 p){ vec2 k=vec2(24.), x=p/uUkuran*k, i=floor(x); float d=9.; for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){ vec2 o=vec2(a,b), h=mod(i+o,k); vec2 q=i+o+.5+.36*(vec2(acak(h),acak(h+9.))*2.-1.)-x; d=min(d,dot(q,q)); } return (1.-smoothstep(0.,.55,d))*.62+N(p,vec2(140.))*.16; }
vec4 W(vec2 p,float t){ return vec4(vec3(.62+.6*t),.96); }` },
  // Satin tenun rapat
  satin: { u: [16, 16], g: `
float T(vec2 p){ vec2 q=p/uUkuran*32.; float a=sin((q.x+q.y)*6.2832)*.5+.5, b=sin((q.x-q.y*3.)*6.2832)*.5+.5; return a*.035+b*.012+N(p,vec2(9.))*.05; }
vec4 W(vec2 p,float t){ return vec4(vec3(.86+.2*N(p,vec2(60.,8.))),.46+.12*N(p,vec2(12.))); }` },
  // Kain tirai: benang silang
  kain: { u: [20, 20], g: `
float T(vec2 p){ vec2 q=p/uUkuran*30.; vec2 s=abs(sin(q*3.14159)); float sel=mod(floor(q.x)+floor(q.y),2.); return mix(s.x*(.5+.5*s.y),s.y*(.5+.5*s.x),sel)*.13+N(p,vec2(20.,60.))*.03; }
vec4 W(vec2 p,float t){ return vec4(vec3(.80+1.3*t),.9); }` },
  // Cat tembok
  tembok: { u: [180, 180], g: `
float T(vec2 p){ return N(p,vec2(26.))*.16+N(p+5.,vec2(80.))*.10+N(p,vec2(190.))*.05; }
vec4 W(vec2 p,float t){ return vec4(srgb(vec3(.885,.868,.862))*(.90+.16*N(p,vec2(3.)))*(.95+.08*t),.88); }` },
  // Pilinan benang wol; x sepanjang benang, y mengelilinginya
  wol: { u: [4, 2.6], g: `
float T(vec2 p){ vec2 q=p/uUkuran; float a=abs(sin((q.x*2.+q.y*2.)*3.14159)); return sqrt(a)*.26+N(p,vec2(60.,36.))*.07; }
vec4 W(vec2 p,float t){ float s=N(p,vec2(50.,30.)); return vec4(srgb(vec3(.76,.17,.25))*(.35+2.1*t)*(.8+.4*s),.95); }` },
  // Plastik doff papan ketik dan tepi meja
  plastik: { u: [14, 14], g: `
float T(vec2 p){ return N(p,vec2(90.))*.022+N(p+2.,vec2(34.))*.016; }
vec4 W(vec2 p,float t){ return vec4(vec3(.95+.05*N(p,vec2(5.))),.46+.14*N(p,vec2(11.))); }` },
} as const;
export type Bahan = { map: THREE.Texture; normalMap: THREE.Texture; roughnessMap: THREE.Texture; aoMap: THREE.Texture };

export function pabrikBahan(renderer: THREE.WebGLRenderer, ukuran: number) {
  const quad = new FullScreenQuad(), semua: THREE.WebGLRenderTarget[] = [];
  return {
    // lebar dan tinggi: ukuran benda dalam mm untuk uv 0..1, supaya seratnya berskala benar
    buat(nama: keyof typeof RESEP, lebar: number, tinggi: number): Bahan {
      const { u, g } = RESEP[nama], uniforms = { uUkuran: { value: new THREE.Vector2(u[0], u[1]) }, uJenis: { value: 0 }, uTeksel: { value: u[0] / ukuran } };
      const m = new THREE.ShaderMaterial({ uniforms, vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }", fragmentShader: DASAR + g + UTAMA, depthTest: false, depthWrite: false, toneMapped: false });
      quad.material = m;
      const [map, normalMap, orm] = [0, 1, 2].map((j) => {
        const rt = new THREE.WebGLRenderTarget(ukuran, ukuran, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, colorSpace: j === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace, anisotropy: 8 });
        uniforms.uJenis.value = j; renderer.setRenderTarget(rt); quad.render(renderer); semua.push(rt);
        rt.texture.repeat.set(lebar / u[0], tinggi / u[1]); return rt.texture;
      });
      renderer.setRenderTarget(null); m.dispose();
      return { map, normalMap, roughnessMap: orm, aoMap: orm };
    },
    buang() { for (const r of semua) r.dispose(); quad.dispose(); },
  };
}
export type Pabrik = ReturnType<typeof pabrikBahan>;

// Cahaya ruangan untuk semua bahan: dinding putih keabu-abuan, cahaya depan yang rata, selimut biru, karpet merah
export function cahayaRuangan(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene(), panel = (warna: string, kuat: number, w: number, h: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(warna).multiplyScalar(kuat), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  panel("#efecea", 0.66, 12, 8, 6, 0, 0); panel("#efedeb", 0.72, 12, 8, 0, 0, 6); panel("#e6e5e6", 0.46, 12, 8, -6, 0, 0); panel("#d6d3d2", 0.36, 12, 8, 0, 0, -6);
  panel("#2a6385", 0.5, 6, 6, -3, 0.6, -5.8); panel("#f7f3f0", 0.95, 12, 12, 0, 4, 0); panel("#6b4a50", 0.3, 12, 12, 0, -4, 0);
  for (const y of [1.1, 2.1, 3.1]) for (const z of [1.5, 3]) panel("#fbf8f5", 5, 1.25, 0.8, 5.2, y, z);
  const p = new THREE.PMREMGenerator(renderer), rt = p.fromScene(s, 0.02);
  p.dispose(); s.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); o.material.dispose(); } });
  return rt;
}
