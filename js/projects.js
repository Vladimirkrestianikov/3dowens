import * as THREE from './three.module.js';
import { GLTFLoader } from './GLTFLoader.js';
import { OrbitControls } from './OrbitControls.js';

const models = [
  { 
    name: "City car", 
    url: "models/Car.glb",
    bgColor: 0xdbc9f7,
    metallic: true
  },
  { 
    name: "Iphone 17 pro", 
    url: "models/iphone_17_pro.glb",
    bgColor: 0xdedede,
    metallic: true
  },
  { 
    name: "Apple", 
    url: "models/Apple.glb",
    bgColor: 0xffffff
  }
];

const grid = document.getElementById("projects-grid");
const viewer = document.getElementById("model-viewer");
const viewerCanvas = document.getElementById("viewer-canvas");
const closeBtn = document.getElementById("close-viewer");
const downloadBtn = document.getElementById("download-model");
const viewerTitle = document.getElementById("viewer-title");

let viewerRenderer, viewerScene, viewerCamera, viewerControls;
let currentModelData = { name: null, object: null, originalUrl: null };

// 
// ПРЕДПРОСМОТР КАРТОЧЕК
// 
models.forEach((model) => {
  const card = document.createElement("div");
  card.classList.add("project-card");

  const canvas = document.createElement("canvas");
  const title = document.createElement("h3");
  title.textContent = model.name;

  const description = document.createElement("p");
  description.textContent = model.description || "";

  card.appendChild(canvas);
  card.appendChild(title);
  card.appendChild(description);
  grid.appendChild(card);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(model.bgColor);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
  camera.position.set(0, 0.5, 2.5);

  const renderer = new THREE.WebGLRenderer({ 
    canvas, 
    antialias: true,
    alpha: false
  });
  renderer.setClearColor(model.bgColor);
  renderer.setSize(300, 220);

  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 1.4);
  hemiLight.position.set(0, 20, 0);
  const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
  dirLight.position.set(3, 6, 5);
  scene.add(hemiLight, dirLight);

  const loader = new GLTFLoader();
  loader.load(model.url, 
    (gltf) => {
      const obj = gltf.scene.clone();

      // металлический эффект
      if (model.metallic) {
        obj.traverse(child => {
          if (child.isMesh) {
            const oldMat = child.material;
            child.material = new THREE.MeshStandardMaterial({
              color: oldMat.color || 0xffffff,
              metalness: 0.9,
              roughness: 0.25,
              envMapIntensity: 1
            });
          }
        });
      }

      const box = new THREE.Box3().setFromObject(obj);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z);
      const scale = 1.5 / maxDim;

      obj.scale.setScalar(scale);
      obj.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
      scene.add(obj);
    },
    undefined,
    (error) => {
      console.error(`Error loading ${model.name}:`, error);
    }
  );

  function animate() {
    requestAnimationFrame(animate);
    if (scene.children.length > 2) {
      scene.children[2].rotation.y += 0.01;
    }
    renderer.render(scene, camera);
  }
  animate();

  card.addEventListener("click", () => openFullViewer(model));
});

//
// ПОЛНОЭКРАННЫЙ ПРОСМОТР
// 
function openFullViewer(model) {
  currentModelData = { 
    name: model.name, 
    object: null, 
    originalUrl: model.url 
  };
  viewer.classList.remove("hidden");
  viewerTitle.textContent = model.name;
  downloadBtn.disabled = true;

  if (viewerRenderer) viewerRenderer.dispose();

  viewerScene = new THREE.Scene();
  viewerScene.background = new THREE.Color(model.bgColor);

  viewerCamera = new THREE.PerspectiveCamera(
    60,
    viewerCanvas.clientWidth / viewerCanvas.clientHeight,
    0.1,
    1000
  );
  viewerCamera.position.set(0, 0, 3);

  viewerRenderer = new THREE.WebGLRenderer({ 
    canvas: viewerCanvas, 
    antialias: true 
  });
  viewerRenderer.setSize(viewerCanvas.clientWidth, viewerCanvas.clientHeight);
  viewerRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  viewerControls = new OrbitControls(viewerCamera, viewerCanvas);
  viewerControls.enableDamping = true;

  const ambient = new THREE.AmbientLight(0xffffff, 0.8);
  const dir1 = new THREE.DirectionalLight(0xffffff, 1.2);
  dir1.position.set(5, 8, 5);
  viewerScene.add(ambient, dir1);

  const loader = new GLTFLoader();
  loader.load(model.url, (gltf) => {
    const object = gltf.scene;
    object.traverse(child => {
      if (child.isMesh && model.metallic) {
        const oldMat = child.material;
        child.material = new THREE.MeshStandardMaterial({
          color: oldMat.color || 0xffffff,
          metalness: 0.9,
          roughness: 0.25
        });
      }
    });

    const box = new THREE.Box3().setFromObject(object);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    const scale = 2 / maxDim;
    
    object.scale.setScalar(scale);
    object.position.set(-center.x * scale, -center.y * scale, -center.z * scale);

    viewerScene.add(object);
    viewerControls.target.set(0, 0, 0);
    viewerControls.update();

    currentModelData.object = object;
    downloadBtn.disabled = false;
  });

  function animate() {
    requestAnimationFrame(animate);
    viewerControls.update();
    viewerRenderer.render(viewerScene, viewerCamera);
  }
  animate();
}

// ===========================
// СКАЧИВАНИЕ МОДЕЛЕЙ
// ===========================
downloadBtn.addEventListener("click", downloadCurrentModel);

function downloadCurrentModel() {
  if (!currentModelData.originalUrl) {
    console.error('No model URL available for download');
    alert('Ошибка: URL модели не найден');
    return;
  }

  console.log('Downloading model:', currentModelData.name);
  
  // Создаем временную ссылку для скачивания
  const link = document.createElement('a');
  link.href = currentModelData.originalUrl;
  link.download = getFileNameFromUrl(currentModelData.originalUrl);
  
  // Добавляем ссылку в DOM, кликаем и удаляем
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  console.log('Download initiated for:', currentModelData.name);
}

function getFileNameFromUrl(url) {
  // Извлекаем имя файла из URL
  return url.split('/').pop() || `${currentModelData.name}.glb`;
}

// Альтернативный метод скачивания через fetch (если нужна обработка CORS)
async function downloadModelViaFetch() {
  try {
    const response = await fetch(currentModelData.originalUrl);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = getFileNameFromUrl(currentModelData.originalUrl);
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Очищаем URL
    setTimeout(() => URL.revokeObjectURL(url), 100);
    
    console.log('Model downloaded successfully via fetch');
    
  } catch (error) {
    console.error('Error downloading model via fetch:', error);
    alert('Ошибка при скачивании модели: ' + error.message);
    
    // Пробуем простой метод как запасной вариант
    const link = document.createElement('a');
    link.href = currentModelData.originalUrl;
    link.download = getFileNameFromUrl(currentModelData.originalUrl);
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

// ===========================
// ЭКСПОРТ В OBJ (дополнительная функция)
// ===========================
function exportToOBJ(object) {
  let objContent = '# Exported 3D Model\n';
  let mtlContent = '# MTL file for exported model\n';
  
  let vertexOffset = 1;
  const materials = new Map();
  
  object.traverse((child) => {
    if (child.isMesh && child.geometry) {
      const geometry = child.geometry;
      const matrix = child.matrixWorld;
      
      // Вершины
      const positionAttribute = geometry.getAttribute('position');
      for (let i = 0; i < positionAttribute.count; i++) {
        const vertex = new THREE.Vector3();
        vertex.fromBufferAttribute(positionAttribute, i);
        vertex.applyMatrix4(matrix);
        objContent += `v ${vertex.x} ${vertex.y} ${vertex.z}\n`;
      }
      
      // Нормали
      const normalAttribute = geometry.getAttribute('normal');
      if (normalAttribute) {
        for (let i = 0; i < normalAttribute.count; i++) {
          const normal = new THREE.Vector3();
          normal.fromBufferAttribute(normalAttribute, i);
          normal.transformDirection(matrix);
          objContent += `vn ${normal.x} ${normal.y} ${normal.z}\n`;
        }
      }
      
      // UV координаты
      const uvAttribute = geometry.getAttribute('uv');
      if (uvAttribute) {
        for (let i = 0; i < uvAttribute.count; i++) {
          const uv = new THREE.Vector2();
          uv.fromBufferAttribute(uvAttribute, i);
          objContent += `vt ${uv.x} ${1.0 - uv.y}\n`;
        }
      }
      
      // Грани
      const index = geometry.index;
      if (index) {
        objContent += `g mesh_${vertexOffset}\n`;
        for (let i = 0; i < index.count; i += 3) {
          const a = index.getX(i) + vertexOffset;
          const b = index.getX(i + 1) + vertexOffset;
          const c = index.getX(i + 2) + vertexOffset;
          
          if (normalAttribute && uvAttribute) {
            objContent += `f ${a}/${a}/${a} ${b}/${b}/${b} ${c}/${c}/${c}\n`;
          } else if (normalAttribute) {
            objContent += `f ${a}//${a} ${b}//${b} ${c}//${c}\n`;
          } else if (uvAttribute) {
            objContent += `f ${a}/${a} ${b}/${b} ${c}/${c}\n`;
          } else {
            objContent += `f ${a} ${b} ${c}\n`;
          }
        }
      }
      
      vertexOffset += positionAttribute.count;
    }
  });
  
  return objContent;
}

// ===========================
// ЗАКРЫТИЕ И УТИЛИТЫ
// ===========================
closeBtn.addEventListener("click", () => {
  viewer.classList.add("hidden");
  if (viewerRenderer) viewerRenderer.dispose();
  currentModelData.object = null;
  downloadBtn.disabled = true;
});

// Обработчик изменения размера окна
window.addEventListener('resize', () => {
  if (viewerCamera && viewerRenderer) {
    viewerCamera.aspect = viewerCanvas.clientWidth / viewerCanvas.clientHeight;
    viewerCamera.updateProjectionMatrix();
    viewerRenderer.setSize(viewerCanvas.clientWidth, viewerCanvas.clientHeight);
  }
});

// Закрытие по клику вне модели
viewer.addEventListener("click", (e) => {
  if (e.target === viewer) {
    viewer.classList.add("hidden");
    if (viewerRenderer) viewerRenderer.dispose();
    currentModelData.object = null;
    downloadBtn.disabled = true;
  }
});

// Добавляем альтернативный метод скачивания по двойному клику
downloadBtn.addEventListener('dblclick', () => {
  console.log('Alternative download method triggered');
  downloadModelViaFetch();
});