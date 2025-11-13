import * as THREE from './three.module.js';
import { GLTFLoader } from './GLTFLoader.js';
import { OrbitControls } from './OrbitControls.js';

let scene, camera, renderer, controls, currentModel;
let container;

export function initViewer(containerElement) {
    console.log('Initializing viewer...');
    container = containerElement;
    
    
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1a1a);

    
    camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 1000);
    camera.position.set(5, 5, 5);

    
    renderer = new THREE.WebGLRenderer({ 
        antialias: true,
        alpha: true
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    
  
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.screenSpacePanning = false;
    controls.minDistance = 0.1;
    controls.maxDistance = 100;

 
    setupLighting();

    
    function animate() {
        requestAnimationFrame(animate);
        controls.update();
        renderer.render(scene, camera);
    }
    animate();

    
    function handleResize() {
        camera.aspect = container.clientWidth / container.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
    }

    window.addEventListener('resize', handleResize);

    console.log('Viewer initialized successfully');
}

function setupLighting() {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(10, 10, 5);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    scene.add(directionalLight);

    const pointLight = new THREE.PointLight(0xffffff, 0.8);
    pointLight.position.set(-5, 5, -5);
    scene.add(pointLight);
}

export function loadModel(modelData) {
    console.log('Loading model data:', modelData);
    
   
    clearCurrentModel();
    
    if (!modelData || !modelData.fileData) {
        console.error('No model data provided');
        createTestCube();
        return;
    }

    const fileExtension = modelData.fileExtension || modelData.fileName?.split('.').pop().toLowerCase();
    console.log('File extension:', fileExtension);

    if (fileExtension === 'glb' || fileExtension === 'gltf') {
        loadGLTFModel(modelData);
    } else {
        console.error('Unsupported file format:', fileExtension);
        createErrorPlaceholder();
    }
}

function loadGLTFModel(modelData) {
    const loader = new GLTFLoader();
    
    
    let urlToLoad = modelData.fileData;
    
  
    if (modelData.fileData.startsWith('data:')) {
        console.log('Loading from Data URL');
        try {
            const blob = dataURLToBlob(modelData.fileData);
            urlToLoad = URL.createObjectURL(blob);
        } catch (error) {
            console.error('Error converting Data URL to Blob:', error);
            createErrorPlaceholder();
            return;
        }
    }
    
    console.log('Loading GLTF from:', urlToLoad.substring(0, 100) + '...');
    
    loader.load(urlToLoad, 
        (gltf) => {
            console.log('GLTF model loaded successfully:', gltf);
            
           
            if (urlToLoad !== modelData.fileData && urlToLoad.startsWith('blob:')) {
                URL.revokeObjectURL(urlToLoad);
            }
            
            const model = gltf.scene;
            
            
            model.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = true;
                    child.receiveShadow = true;
                    console.log('Mesh found:', child.name, child.geometry.attributes.position.count + ' vertices');
                }
            });

            
            centerAndScaleModel(model);
            
            scene.add(model);
            currentModel = model;

            console.log('Model added to scene successfully');
        },
        (progress) => {
            const percent = progress.lengthComputable 
                ? (progress.loaded / progress.total * 100)
                : (progress.loaded / (1024 * 1024)); 
            console.log('Loading progress:', percent.toFixed(2) + '%');
        },
        (error) => {
            console.error('Error loading GLTF model:', error);
            
            
            if (urlToLoad !== modelData.fileData && urlToLoad.startsWith('blob:')) {
                URL.revokeObjectURL(urlToLoad);
            }
            
            createErrorPlaceholder();
        }
    );
}

function dataURLToBlob(dataURL) {
    const parts = dataURL.split(';base64,');
    const contentType = parts[0].split(':')[1];
    const raw = window.atob(parts[1]);
    const rawLength = raw.length;
    const uInt8Array = new Uint8Array(rawLength);

    for (let i = 0; i < rawLength; ++i) {
        uInt8Array[i] = raw.charCodeAt(i);
    }

    return new Blob([uInt8Array], { type: contentType });
}

function centerAndScaleModel(model) {
    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    const scale = maxDim > 0 ? 5 / maxDim : 1;

    console.log('Model bounds:', { center, size, maxDim, scale });

    
    const modelContainer = new THREE.Group();
    
    
    model.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
    model.scale.setScalar(scale);
    
    modelContainer.add(model);
    
  
    controls.target.copy(center);
    controls.update();
    
   
    focusOnModel(modelContainer);
    
    return modelContainer;
}

function focusOnModel(model) {
    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    const fov = camera.fov * (Math.PI / 180);
    
    let distance = maxDim / (2 * Math.tan(fov / 2));
    distance *= 1.5; 
    
    camera.position.set(center.x, center.y, center.z + distance);
    controls.target.set(center.x, center.y, center.z);
    controls.update();
}

function clearCurrentModel() {
    if (currentModel) {
        scene.remove(currentModel);
        disposeModel(currentModel);
        currentModel = null;
    }
}

function disposeModel(model) {
    model.traverse((child) => {
        if (child.isMesh) {
            if (child.geometry) {
                child.geometry.dispose();
            }
            if (child.material) {
                if (Array.isArray(child.material)) {
                    child.material.forEach(material => material.dispose());
                } else {
                    child.material.dispose();
                }
            }
        }
    });
}

function createTestCube() {
    const geometry = new THREE.BoxGeometry(2, 2, 2);
    const material = new THREE.MeshStandardMaterial({ 
        color: 0x4a6cf7,
        roughness: 0.7,
        metalness: 0.2
    });
    const cube = new THREE.Mesh(geometry, material);
    cube.castShadow = true;
    cube.receiveShadow = true;
    scene.add(cube);
    currentModel = cube;
    
    controls.target.set(0, 0, 0);
    controls.update();
}

function createErrorPlaceholder() {
    const geometry = new THREE.ConeGeometry(1, 2, 4);
    const material = new THREE.MeshStandardMaterial({ 
        color: 0xff0000,
        wireframe: true
    });
    const cone = new THREE.Mesh(geometry, material);
    cone.castShadow = true;
    cone.receiveShadow = true;
    scene.add(cone);
    currentModel = cone;
    
    controls.target.set(0, 0, 0);
    controls.update();
}


export function toggleWireframe() {
    if (currentModel) {
        currentModel.traverse((child) => {
            if (child.isMesh) {
                if (Array.isArray(child.material)) {
                    child.material.forEach(material => {
                        material.wireframe = !material.wireframe;
                    });
                } else {
                    child.material.wireframe = !child.material.wireframe;
                }
            }
        });
    }
}

export function toggleBackground() {
    scene.background = scene.background.equals(new THREE.Color(0x1a1a1a)) 
        ? new THREE.Color(0xf5e9da) 
        : new THREE.Color(0x1a1a1a);
}

export function resetView() {
    if (currentModel) {
        focusOnModel(currentModel);
    } else {
        controls.reset();
    }
}

export function clearViewer() {
    clearCurrentModel();
    createTestCube();
}


window.loadModel = loadModel;
window.toggleWireframe = toggleWireframe;
window.toggleBackground = toggleBackground;
window.resetView = resetView;
window.clearViewer = clearViewer;