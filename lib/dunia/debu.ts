// Debu halus di udara. Letak dan lajunya dihitung di GPU, dan terlihat saat melewati sinar matahari.
import * as THREE from "three";
import { GPUComputationRenderer } from "three/addons/misc/GPUComputationRenderer.js";
import { FASE } from "./lensa";

const KOTAK = "const vec3 lo=vec3(-230.,1.,-190.), hi=vec3(230.,210.,150.);";
export function buatDebu(renderer: THREE.WebGLRenderer, lampu: THREE.DirectionalLight, sisi: number, kecil: boolean) {
  const hitung = new GPUComputationRenderer(sisi, sisi, renderer); if (kecil) hitung.setDataType(THREE.HalfFloatType);
  const letak = hitung.createTexture(), laju = hitung.createTexture(), a = letak.image.data as unknown as Float32Array, b = laju.image.data as unknown as Float32Array;
  for (let i = 0; i < a.length; i += 4) { a[i] = -230 + Math.random() * 460; a[i + 1] = Math.random() * 210; a[i + 2] = -190 + Math.random() * 340; a[i + 3] = Math.random(); b[i] = b[i + 1] = b[i + 2] = 0; b[i + 3] = 1; }
  const vLaju = hitung.addVariable("tLaju", `uniform float dt,waktu; uniform vec3 uTiup,uTiupV;
void main(){ vec2 uv=gl_FragCoord.xy/resolution.xy; vec4 P=texture2D(tLetak,uv); vec3 v=texture2D(tLaju,uv).xyz, p=P.xyz*.021+P.w*.6;
  // Aliran ABC: berputar-putar tanpa menumpuk di satu tempat
  vec3 arus=vec3(sin(p.y*1.3+waktu*.21)+cos(p.z*1.7-waktu*.13),sin(p.z*1.1+waktu*.17)+cos(p.x*1.5+waktu*.11),sin(p.x*1.2-waktu*.19)+cos(p.y*1.6+waktu*.23))*3.4;
  arus.y-=.5+P.w; v+=(arus-v)*min(1.,dt*.9); vec3 d=P.xyz-uTiup; v+=uTiupV*exp(-dot(d,d)/700.)*min(1.,dt*5.);
  gl_FragColor=vec4(clamp(v,-90.,90.),1.); }`, laju);
  const vLetak = hitung.addVariable("tLetak", `uniform float dt; ${KOTAK}
void main(){ vec2 uv=gl_FragCoord.xy/resolution.xy; vec4 P=texture2D(tLetak,uv); vec3 p=P.xyz+texture2D(tLaju,uv).xyz*dt; gl_FragColor=vec4(lo+mod(p-lo,hi-lo),P.w); }`, letak);
  hitung.setVariableDependencies(vLaju, [vLaju, vLetak]); hitung.setVariableDependencies(vLetak, [vLaju, vLetak]);
  Object.assign(vLaju.material.uniforms, { dt: { value: 0 }, waktu: { value: 0 }, uTiup: { value: new THREE.Vector3(0, -999, 0) }, uTiupV: { value: new THREE.Vector3() } }); vLetak.material.uniforms.dt = { value: 0 };
  const galat = hitung.init(); if (galat) console.warn(galat);

  const n = sisi * sisi, g = new THREE.BufferGeometry(), id = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) id.set([((i % sisi) + 0.5) / sisi, (Math.floor(i / sisi) + 0.5) / sisi, 0], i * 3);
  g.setAttribute("position", new THREE.BufferAttribute(id, 3));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { tLetak: { value: null }, tBayang: { value: null }, uMatriks: { value: lampu.shadow.matrix }, uArah: { value: new THREE.Vector3() }, uSurya: { value: new THREE.Color() }, uTinggi: { value: 1000 } },
    vertexShader: `precision highp sampler2DShadow; uniform sampler2D tLetak; uniform sampler2DShadow tBayang; uniform mat4 uMatriks; uniform vec3 uArah,uSurya; uniform float uTinggi; varying vec3 vC; ${FASE}
void main(){ vec4 P=texture2D(tLetak,position.xy), q=viewMatrix*vec4(P.xyz,1.); gl_Position=projectionMatrix*q; vec3 s=(uMatriks*vec4(P.xyz,1.)).xyz;
  float sinar=(any(lessThan(s,vec3(0.)))||any(greaterThan(s,vec3(1.))))?0.:texture(tBayang,vec3(s.xy,s.z-.001)); float c=dot(normalize(P.xyz-cameraPosition),uArah);
  float px=mix(.12,.46,P.w*P.w*P.w*P.w)*projectionMatrix[1][1]*.5*uTinggi/-q.z, tampak=min(1.,px*px/3.4); gl_PointSize=max(px,1.6)*1.5;
  vC=uSurya*(sinar*(fRay(c)+fMie(c,.6)*1.6)+.004)*tampak*1.5; }`,
    fragmentShader: `varying vec3 vC; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vC*smoothstep(1.,.15,r),1.); }`,
  });
  const titik = new THREE.Points(g, m); titik.frustumCulled = false; titik.renderOrder = 9;
  return {
    titik,
    jalan(dt: number, waktu: number, tiup: THREE.Vector3, tiupV: THREE.Vector3) {
      const u = vLaju.material.uniforms; u.dt.value = vLetak.material.uniforms.dt.value = dt; u.waktu.value = waktu; u.uTiup.value.copy(tiup); u.uTiupV.value.copy(tiupV); hitung.compute();
      m.uniforms.tLetak.value = hitung.getCurrentRenderTarget(vLetak).texture; m.uniforms.tBayang.value = lampu.shadow.map?.depthTexture ?? null;
      m.uniforms.uArah.value.copy(lampu.position).sub(lampu.target.position).normalize(); m.uniforms.uSurya.value.copy(lampu.color).multiplyScalar(lampu.intensity);
    },
    tinggi(h: number) { m.uniforms.uTinggi.value = h; },
    buang() { hitung.dispose(); g.dispose(); m.dispose(); },
  };
}
