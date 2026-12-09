/* SAMPLE — 3D 에셋 불러오기 (Meshy 결과물, 외부 라이브러리 없이)
   - 형식: assets/<이름>.json (위치·법선·UV·인덱스, base64) + assets/<이름>.jpg (기본 색 텍스처)
     Meshy GLB를 도구로 변환해 만듦 (웹 게시가 .glb를 받지 않아서). 원본 GLB는 작업 폴더에 보관
   - ASSET.load(이름, json 경로, spec) → Promise. spec: { fit:'h'(높이)|'max'(가장 긴 변), size: m, rot:[x,y,z] 먼저 돌릴 각도, center: true면 가운데가 원점(기본: 바닥 가운데) }
   - 실패하면 null, 게임은 기존 도형을 그대로 씀 */
const ASSET = {
  cache: {},
  async load(name, url, spec){ if (typeof spec === 'number') spec = { fit: 'h', size: spec };
    if (this.cache[name] !== undefined) return this.cache[name];
    try {
      const D = await (await fetch(url)).json();
      const bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bytes(D.pos)), 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(bytes(D.nrm)), 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bytes(D.uv)), 2));
      const I = { 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[D.idxType];
      geo.setIndex(new THREE.BufferAttribute(new I(bytes(D.idx)), 1));
      const mat = new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0.05 });
      const img = new Image(); img.src = D.tex; await img.decode();
      const tex = new THREE.Texture(img); tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true; mat.map = tex;
      /* 회전 → 크기 맞추기 → 원점(바닥 가운데 또는 가운데) */
      if (spec.rot) geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...spec.rot)));
      geo.computeBoundingBox(); let b = geo.boundingBox; const d = new THREE.Vector3().subVectors(b.max, b.min);
      const s = spec.size / (spec.fit === 'max' ? Math.max(d.x, d.y, d.z) : d.y);
      geo.translate(-(b.min.x + b.max.x)/2, spec.center ? -(b.min.y + b.max.y)/2 : -b.min.y, -(b.min.z + b.max.z)/2); geo.scale(s, s*(spec.sy || 1), s); if (spec.sy) geo.computeVertexNormals();
      geo.computeBoundingBox(); b = geo.boundingBox; const dims = new THREE.Vector3().subVectors(b.max, b.min);
      return this.cache[name] = { geo, mat, dims };
    } catch (e) { console.warn('에셋 불러오기 실패', name, e); return this.cache[name] = null; }
  },
  dims(name){ const a = this.cache[name]; return a ? a.dims : null; },
  mesh(name){ const a = this.cache[name]; return a ? new THREE.Mesh(a.geo, a.mat) : null; },
};
