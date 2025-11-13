import { initViewer } from './viewer.js';

const fileInput = document.getElementById('file-input');
const uploadBtn = document.getElementById('upload-btn');
const modelName = document.getElementById('modelName');
const modelDesc = document.getElementById('modelDesc');
const modelsList = document.getElementById('models-list');
const fileNameDisplay = document.querySelector('.file-name');

let currentFile = null;
let currentModelData = null;
let isViewerActive = false;


document.addEventListener('DOMContentLoaded', () => {
    console.log('Initializing GLB upload page...');
    
   
    const viewerRoot = document.getElementById('viewer-root');
    if (viewerRoot) {
        initViewer(viewerRoot);
    }
    
    
    loadSavedModels();
    

    setupControlButtons();
    
    console.log('GLB upload page initialized');
});

function setupControlButtons() {
    const wireframeBtn = document.getElementById('btn-wireframe');
    const bgBtn = document.getElementById('btn-bg');
    const resetBtn = document.getElementById('btn-reset');
    
    if (wireframeBtn) {
        wireframeBtn.addEventListener('click', () => {
            console.log('Wireframe button clicked');
            if (window.toggleWireframe) window.toggleWireframe();
        });
    }
    
    if (bgBtn) {
        bgBtn.addEventListener('click', () => {
            console.log('Background button clicked');
            if (window.toggleBackground) window.toggleBackground();
        });
    }
    
    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            console.log('Reset button clicked');
            if (window.resetView) window.resetView();
        });
    }
}


uploadBtn.addEventListener('click', handleUpload);

function handleUpload() {
    if (!currentFile) {
        alert('Выберите файл GLB модели!');
        return;
    }
    
    const name = modelName.value.trim() || currentFile.name.replace(/\.(glb|gltf)$/, "");
    const desc = modelDesc.value.trim() || 'Без описания';

    if (!name) {
        alert('Введите название модели!');
        return;
    }

    console.log('Uploading GLB file:', currentFile.name, 'Size:', (currentFile.size / 1024 / 1024).toFixed(2) + ' MB');

   
    saveModelInfo(currentFile, name, desc);
}

function saveModelInfo(file, name, desc) {
    const models = JSON.parse(localStorage.getItem('userModels') || '[]');
    
    
    const existingModel = models.find(model => model.name === name);
    if (existingModel) {
        if (!confirm('Модель с таким названием уже существует. Перезаписать?')) {
            return;
        }
       
        const index = models.findIndex(model => model.name === name);
        models.splice(index, 1);
    }
    

    const reader = new FileReader();
    
    reader.onload = function(e) {
        const modelData = {
            id: Date.now(),
            name: name,
            description: desc,
            fileName: file.name,
            fileType: file.type,
            fileSize: file.size,
            fileData: e.target.result,
            fileExtension: file.name.split('.').pop().toLowerCase(),
            uploadDate: new Date().toISOString(),
            modelStats: {
                fileSizeMB: (file.size / 1024 / 1024).toFixed(2),
                uploadDate: new Date().toLocaleDateString('ru-RU')
            }
        };
        
        models.push(modelData);
        localStorage.setItem('userModels', JSON.stringify(models));
        console.log('GLB model info saved to localStorage');
        
      
        loadSavedModels();
        
        
        if (window.loadModel) {
            window.loadModel(modelData);
            isViewerActive = true;
        }
        
       
        clearForm();
        
        
        showNotification(`Модель "${name}" успешно загружена!`, 'success');
    };
    
    reader.onerror = function(error) {
        console.error('Error reading GLB file:', error);
        showNotification('Ошибка при чтении GLB файла', 'error');
    };
    
    reader.readAsDataURL(file);
}

function loadSavedModels() {
    const models = JSON.parse(localStorage.getItem('userModels') || '[]');
    
    if (models.length === 0) {
        modelsList.innerHTML = '<p class="placeholder">Пока ничего нет...</p>';
        return;
    }
    
   
    models.sort((a, b) => new Date(b.uploadDate) - new Date(a.uploadDate));
    
    modelsList.innerHTML = '';
    models.forEach(model => {
        addModelToList(model);
    });
    
    console.log('Loaded saved GLB models:', models.length);
}

function addModelToList(model) {
    const item = document.createElement('div');
    item.className = 'model-item';
    item.setAttribute('data-id', model.id);
    
    const uploadDate = new Date(model.uploadDate).toLocaleDateString('ru-RU');
    
    item.innerHTML = `
        <div class="model-info">
            <strong>${model.name}</strong>
            <p>${model.description}</p>
            <div class="model-meta">
                <small>Название:  ${model.fileName}</small>
                <small>Размер:  ${model.modelStats?.fileSizeMB || '0'} MB</small>
                <small>Дата:  ${uploadDate}</small>
            </div>
        </div>
        <div class="model-actions">
            <button class="view-btn"> Просмотр</button>
            <button class="delete-btn"> Удалить</button>
        </div>
    `;
    
    const viewBtn = item.querySelector('.view-btn');
    viewBtn.addEventListener('click', () => {
        console.log('View button clicked for:', model.name);
        
        
        if (isViewerActive) {
            if (!confirm('Вы точно хотите закрыть текущую 3D модель? Новая модель заменит текущую.')) {
                return;
            }
        }
        
        if (window.loadModel) {
            window.loadModel(model);
            isViewerActive = true;
        }
        
     
        document.querySelectorAll('.model-item').forEach(item => {
            item.classList.remove('active');
        });
        item.classList.add('active');
        
        currentModelData = model;
    });
    
    const deleteBtn = item.querySelector('.delete-btn');
    deleteBtn.addEventListener('click', () => {
        console.log('Delete button clicked for:', model.name);
        deleteModel(model.id, item);
    });
    
    modelsList.appendChild(item);
}

function downloadModel(model) {
    try {
      
        const byteString = atob(model.fileData.split(',')[1]);
        const mimeString = model.fileData.split(',')[0].split(':')[1].split(';')[0];
        const ab = new ArrayBuffer(byteString.length);
        const ia = new Uint8Array(ab);
        
        for (let i = 0; i < byteString.length; i++) {
            ia[i] = byteString.charCodeAt(i);
        }
        
        const blob = new Blob([ab], { type: mimeString });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = model.fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
       
        setTimeout(() => URL.revokeObjectURL(url), 100);
        
        showNotification(`Модель "${model.name}" скачана!`, 'success');
        
    } catch (error) {
        console.error('Error downloading model:', error);
        showNotification('Ошибка при скачивании модели', 'error');
    }
}

function deleteModel(modelId, element) {
    if (confirm('Вы уверены, что хотите удалить эту модель?')) {
        const models = JSON.parse(localStorage.getItem('userModels') || '[]');
        const updatedModels = models.filter(model => model.id !== modelId);
        
        localStorage.setItem('userModels', JSON.stringify(updatedModels));
        element.remove();
        
       
        if (currentModelData && currentModelData.id === modelId) {
            currentModelData = null;
            if (window.clearViewer) {
                window.clearViewer();
                isViewerActive = false;
            }
        }
        
    
        if (updatedModels.length === 0) {
            modelsList.innerHTML = '<p class="placeholder">Пока ничего нет...</p>';
        }
        
        console.log('Model deleted:', modelId);
        showNotification('Модель удалена', 'info');
    }
}

function clearForm() {
    fileInput.value = '';
    modelName.value = '';
    modelDesc.value = '';
    if (fileNameDisplay) {
        fileNameDisplay.textContent = '';
    }
    currentFile = null;
}


fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        currentFile = e.target.files[0];
        
        
        const fileExt = currentFile.name.split('.').pop().toLowerCase();
        
        if (fileExt !== 'glb' && fileExt !== 'gltf') {
            alert('Пожалуйста, выберите файл в формате GLB или GLTF!\n\nGLB - рекомендуемый формат (один файл со всеми текстурами)');
            clearForm();
            return;
        }
        
        const fileSizeMB = (currentFile.size / 1024 / 1024).toFixed(2);
        if (fileNameDisplay) {
            fileNameDisplay.textContent = `${currentFile.name} (${fileSizeMB} MB)`;
        }
        
        
        if (!modelName.value.trim()) {
            modelName.value = currentFile.name.replace(/\.(glb|gltf)$/, "");
        }
        
        console.log('GLB file selected:', currentFile.name, 'Size:', fileSizeMB + ' MB');
        
       
        if (isViewerActive) {
            if (!confirm('Вы точно хотите закрыть текущую 3D модель? Новая модель заменит текущую.')) {
                clearForm();
                return;
            }
        }
        
     
        previewModel(currentFile);
        
    } else {
        if (fileNameDisplay) {
            fileNameDisplay.textContent = '';
        }
        currentFile = null;
    }
});

function previewModel(file) {
    const objectUrl = URL.createObjectURL(file);
    const previewModelData = {
        fileData: objectUrl,
        name: file.name,
        fileExtension: file.name.split('.').pop().toLowerCase()
    };
    
    if (window.loadModel) {
        window.loadModel(previewModelData);
        isViewerActive = true;
    }
}


document.addEventListener('DOMContentLoaded', () => {
    const uploadForm = document.querySelector('.upload-form');
    
    if (uploadForm) {
        uploadForm.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadForm.classList.add('drag-over');
        });
        
        uploadForm.addEventListener('dragleave', (e) => {
            e.preventDefault();
            uploadForm.classList.remove('drag-over');
        });
        
        uploadForm.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadForm.classList.remove('drag-over');
            
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                const file = files[0];
                const fileExt = file.name.split('.').pop().toLowerCase();
                
                if (fileExt === 'glb' || fileExt === 'gltf') {
                    
                    
                    if (isViewerActive) {
                        if (!confirm('Вы точно хотите закрыть текущую 3D модель? Новая модель заменит текущую.')) {
                            return;
                        }
                    }
                    
                    fileInput.files = files;
                    const event = new Event('change', { bubbles: true });
                    fileInput.dispatchEvent(event);
                } else {
                    alert('Пожалуйста, перетащите файл в формате GLB или GLTF!');
                }
            }
        });
    }
});

function showNotification(message, type = 'info') {
   
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
   
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 12px 20px;
        border-radius: 8px;
        color: white;
        font-weight: 600;
        z-index: 1000;
        opacity: 0;
        transform: translateX(100%);
        transition: all 0.3s ease;
    `;
    
    if (type === 'success') {
        notification.style.backgroundColor = '#27503bff';
    } else if (type === 'error') {
        notification.style.backgroundColor = '#f44336';
    } else {
        notification.style.backgroundColor = '#55236cff';
    }
    
    document.body.appendChild(notification);
    
    
    setTimeout(() => {
        notification.style.opacity = '1';
        notification.style.transform = 'translateX(0)';
    }, 100);
    
   
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 3000);
}


window.addEventListener('beforeunload', (e) => {
    if (isViewerActive) {
        e.preventDefault();
        e.returnValue = 'У вас есть незавершенные изменения в 3D модели. Вы уверены, что хотите уйти?';
    }
});


export { loadSavedModels, clearForm, currentModelData, isViewerActive };