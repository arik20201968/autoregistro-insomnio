/**
 * Autorregistro de Insomnio - Aplicación Refactorizada
 * Arquitectura modular con clases ES6 y mejores prácticas
 */

// Configuración global
const CONFIG = {
    STORAGE_KEYS: {
        REGISTROS: 'insomniaRegistros',
        USER_NAME: 'userName',
        THEME: 'theme'
    },
    THEMES: {
        LIGHT: 'light',
        DARK: 'dark'
    },
    VALIDATION: {
        MIN_RATING: 1,
        MAX_RATING: 5
    },
    PDF: {
        TEMP_DIV_WIDTH: '750px',
        CANVAS_SCALE: 1.5
    }
};

// Utilidades generales
class Utils {
    static sanitizeHTML(str) {
        const div = document.createElement('div');
        div.textContent = str || '';
        return div.innerHTML;
    }

    static formatTimeToAMPM(timeString) {
        if (!timeString) return 'N/A';
        const [hours, minutes] = timeString.split(':');
        let h = parseInt(hours, 10);
        const m = parseInt(minutes, 10);
        if (isNaN(h) || isNaN(m)) return 'N/A';
        const ampm = h >= 12 ? 'PM' : 'AM';
        h = h % 12 || 12;
        return `${h}:${m < 10 ? '0' : ''}${m} ${ampm}`;
    }

    static formatDate(dateString) {
        return new Date(dateString).toLocaleDateString('es-ES', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }

    static getCurrentDate() {
        return new Date().toISOString().split('T')[0];
    }

    static generateId() {
        return Date.now();
    }

    static debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
}

// Manejo de almacenamiento local
class StorageManager {
    static safeGet(key, defaultValue = null) {
        try {
            return localStorage.getItem(key) || defaultValue;
        } catch (error) {
            console.error(`Error reading from localStorage (${key}):`, error);
            return defaultValue;
        }
    }

    static safeSet(key, value) {
        try {
            localStorage.setItem(key, value);
            return true;
        } catch (error) {
            console.error(`Error saving to localStorage (${key}):`, error);
            alert('Error al guardar los datos. Es posible que el almacenamiento esté lleno.');
            return false;
        }
    }

    static safeRemove(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (error) {
            console.error(`Error removing from localStorage (${key}):`, error);
            return false;
        }
    }
}

// Validador de datos
class DataValidator {
    static validateRegistro(data) {
        const errors = [];

        if (!data.nombre || data.nombre.trim().length === 0) {
            errors.push('El nombre es obligatorio');
        }

        if (!data.fecha) {
            errors.push('La fecha es obligatoria');
        }

        if (data.calidadSueno && (data.calidadSueno < CONFIG.VALIDATION.MIN_RATING || data.calidadSueno > CONFIG.VALIDATION.MAX_RATING)) {
            errors.push(`La calidad del sueño debe estar entre ${CONFIG.VALIDATION.MIN_RATING} y ${CONFIG.VALIDATION.MAX_RATING}`);
        }

        if (data.efectividadIntervencion && (data.efectividadIntervencion < CONFIG.VALIDATION.MIN_RATING || data.efectividadIntervencion > CONFIG.VALIDATION.MAX_RATING)) {
            errors.push(`La efectividad de la intervención debe estar entre ${CONFIG.VALIDATION.MIN_RATING} y ${CONFIG.VALIDATION.MAX_RATING}`);
        }

        return errors;
    }
}

// Manejo de temas
class ThemeManager {
    constructor() {
        this.themeSwitcher = document.getElementById('themeSwitcher');
        this.currentTheme = StorageManager.safeGet(CONFIG.STORAGE_KEYS.THEME, CONFIG.THEMES.LIGHT);
        this.init();
    }

    init() {
        if (!this.themeSwitcher) {
            console.error('❌ Theme switcher element not found');
            return;
        }

        this.applyTheme(this.currentTheme);
        this.themeSwitcher.addEventListener('click', () => this.toggleTheme());
    }

    applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        this.themeSwitcher.textContent = theme === CONFIG.THEMES.LIGHT ? '🌙' : '☀️';
        this.currentTheme = theme;
    }

    toggleTheme() {
        const newTheme = this.currentTheme === CONFIG.THEMES.LIGHT ? CONFIG.THEMES.DARK : CONFIG.THEMES.LIGHT;
        this.applyTheme(newTheme);
        StorageManager.safeSet(CONFIG.STORAGE_KEYS.THEME, newTheme);
    }
}

// Manejo de recomendaciones
class RecommendationsManager {
    constructor() {
        this.toggleBtn = document.getElementById('toggleRecomendaciones');
        this.content = document.getElementById('recomendacionesContent');
        this.init();
    }

    init() {
        if (!this.toggleBtn || !this.content) {
            console.error('❌ Recommendations elements not found');
            console.log('Toggle button:', this.toggleBtn);
            console.log('Content element:', this.content);
            return;
        }

        console.log('✅ Recommendations manager initialized');
        this.toggleBtn.addEventListener('click', () => this.toggle());
    }

    toggle() {
        console.log('📋 Toggling recommendations');
        const isOpen = this.content.classList.toggle('recommendations-content--open');
        this.toggleBtn.setAttribute('aria-expanded', isOpen.toString());
        this.content.setAttribute('aria-hidden', (!isOpen).toString());
        console.log('📋 Recommendations open:', isOpen);
    }
}

// Generador de PDF
class PDFGenerator {
    constructor() {
        this.modal = document.getElementById('pdfPreviewModal');
        this.previewArea = document.getElementById('pdfPreviewArea');
        this.closeBtn = document.getElementById('closePreviewModalBtn');
        this.closeFooterBtn = document.getElementById('closePreviewModalFooterBtn');
        this.downloadBtn = document.getElementById('downloadPdfActualBtn');
        
        this.currentRegistro = null;
        this.allRegistros = false;
        
        this.init();
    }

    init() {
        if (!this.modal) return;

        this.closeBtn?.addEventListener('click', () => this.closeModal());
        this.closeFooterBtn?.addEventListener('click', () => this.closeModal());
        this.downloadBtn?.addEventListener('click', () => this.downloadPDF());

        // Close on outside click
        window.addEventListener('click', (event) => {
            if (event.target === this.modal) {
                this.closeModal();
            }
        });

        // Close on Escape key
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && this.modal.style.display === 'flex') {
                this.closeModal();
            }
        });
    }

    async showPreview(registros, isAllRegistros = false) {
        if (!this.checkLibraries()) return;

        this.currentRegistro = isAllRegistros ? null : registros[0];
        this.allRegistros = isAllRegistros;

        this.previewArea.innerHTML = '<p aria-live="polite">Generando previsualización...</p>';
        this.modal.style.display = 'flex';
        this.closeBtn?.focus();

        try {
            const imageDataUrl = await this.generateImage(registros);
            this.previewArea.innerHTML = `<img src="${imageDataUrl}" alt="Previsualización del PDF" style="max-width: 100%; height: auto;">`;
        } catch (error) {
            console.error("Error generando previsualización:", error);
            this.previewArea.innerHTML = '<p role="alert">Error al generar la previsualización. Intente de nuevo.</p>';
        }
    }

    async generateImage(registros) {
        if (!this.checkLibraries()) {
            throw new Error('html2canvas library not loaded');
        }

        const combinedHtml = registros.map(reg => this.getRegistroHTML(reg)).join('');
        const tempDiv = this.createTempDiv(combinedHtml);

        try {
            const canvas = await html2canvas(tempDiv, {
                scale: CONFIG.PDF.CANVAS_SCALE,
                useCORS: true,
                logging: false,
                width: tempDiv.scrollWidth,
                height: tempDiv.scrollHeight,
                windowWidth: tempDiv.scrollWidth,
                windowHeight: tempDiv.scrollHeight
            });

            return canvas.toDataURL('image/png');
        } finally {
            this.cleanupTempDiv(tempDiv);
        }
    }

    createTempDiv(html) {
        const tempDiv = document.createElement('div');
        tempDiv.style.position = 'absolute';
        tempDiv.style.left = '-9999px';
        tempDiv.style.width = CONFIG.PDF.TEMP_DIV_WIDTH;
        tempDiv.innerHTML = html;
        document.body.appendChild(tempDiv);
        return tempDiv;
    }

    cleanupTempDiv(tempDiv) {
        if (document.body.contains(tempDiv)) {
            document.body.removeChild(tempDiv);
        }
    }

    getRegistroHTML(registro) {
        const boolToStr = (val) => val ? 'Sí' : 'No';
        const displayDate = Utils.formatDate(registro.fecha);

        const sanitizedData = {
            nombre: Utils.sanitizeHTML(registro.nombre || 'N/A'),
            actividadesCama: Utils.sanitizeHTML(registro.actividadesCama || 'N/A').replace(/\n/g, '<br>'),
            pensamientosEmocionesNoDormir: Utils.sanitizeHTML(registro.pensamientosEmocionesNoDormir || 'N/A').replace(/\n/g, '<br>'),
            actividadSalirCama: Utils.sanitizeHTML(registro.actividadSalirCama || 'N/A').replace(/\n/g, '<br>'),
            intervencionesUtilizadas: Utils.sanitizeHTML(registro.intervencionesUtilizadas || 'N/A').replace(/\n/g, '<br>'),
            notasAdicionales: Utils.sanitizeHTML(registro.notasAdicionales || 'N/A').replace(/\n/g, '<br>')
        };

        return `
            <div class="pdf-export-content" style="margin-bottom: 20px; page-break-after: always; padding: 20px; border: 1px solid #eee; background-color: #fff; color: #000;">
                <h1 style="color: #000; font-size: 1.5em; margin-bottom: 15px; text-align: center;">Autorregistro de Control de Estímulos para el Insomnio</h1>
                <p style="margin-bottom: 5px;"><span class="label">Nombre:</span> ${sanitizedData.nombre}</p>
                <p style="margin-bottom: 15px;"><span class="label">Fecha:</span> ${displayDate}</p>
                
                <h2 style="color: #000; font-size: 1.2em; margin-top: 20px; margin-bottom: 10px; border-bottom: 1px solid #ccc; padding-bottom: 5px;">Actividades Previas</h2>
                <p><span class="label">Evitó estimulantes:</span> ${boolToStr(registro.evitarEstimulantes)}</p>
                <p><span class="label">Evitó ejercicio intenso cerca de dormir:</span> ${boolToStr(registro.evitarEjercicioIntenso)}</p>
                <p><span class="label">Evitó alimentos abundantes antes de acostarse:</span> ${boolToStr(registro.evitarAlimentosAbundantes)}</p>
                <p><span class="label">Evitó exposición a luz azul antes de dormir:</span> ${boolToStr(registro.evitarExposicionLuz)}</p>
                <p><span class="label">Manejo de estrés y preocupación:</span> ${boolToStr(registro.evitarEstresPreocupacion)}</p>

                <h2 style="color: #000; font-size: 1.2em; margin-top: 20px; margin-bottom: 10px; border-bottom: 1px solid #ccc; padding-bottom: 5px;">Detalles del Sueño</h2>
                <p><span class="label">Hora de Ir a la Cama (intento de dormir):</span> ${Utils.formatTimeToAMPM(registro.horaIrCama)}</p>
                <p><span class="label">Actividades en la Cama:</span><br>${sanitizedData.actividadesCama}</p>
                <p><span class="label">Pensamientos/Emociones al No Dormir:</span><br>${sanitizedData.pensamientosEmocionesNoDormir}</p>
                <p><span class="label">¿Se Levantó de la cama?:</span> ${boolToStr(registro.meLevanteCama)}</p>
                ${registro.meLevanteCama ? `
                    <p><span class="label">Hora de Salir de la Cama:</span> ${Utils.formatTimeToAMPM(registro.horaSalirCama)}</p>
                    <p><span class="label">Actividad Realizada al Salir de la Cama:</span><br>${sanitizedData.actividadSalirCama}</p>
                    <p><span class="label">Hora de Regresar a la Cama:</span> ${Utils.formatTimeToAMPM(registro.horaRegresarCama)}</p>
                ` : ''}
                <p><span class="label">Hora de Dormir (aproximada):</span> ${Utils.formatTimeToAMPM(registro.horaDormirFinalmente)}</p>
                <p><span class="label">Hora de Levantarse (fija por la mañana):</span> ${Utils.formatTimeToAMPM(registro.horaLevantarseFija)}</p>
                <p><span class="label">Calidad del Sueño (1-5):</span> ${registro.calidadSueno || 'N/A'} / 5</p>

                <h2 style="color: #000; font-size: 1.2em; margin-top: 20px; margin-bottom: 10px; border-bottom: 1px solid #ccc; padding-bottom: 5px;">Retroalimentación</h2>
                <p><span class="label">Intervenciones Utilizadas:</span><br>${sanitizedData.intervencionesUtilizadas}</p>
                <p><span class="label">Efectividad de la Intervención (1-5):</span> ${registro.efectividadIntervencion || 'N/A'} / 5</p>
                <p><span class="label">Notas Adicionales:</span><br>${sanitizedData.notasAdicionales}</p>
            </div>
        `;
    }

    async downloadPDF() {
        try {
            if (!this.checkJsPDF()) return;

            const { jsPDF } = window.jspdf;
            const pdf = new jsPDF('p', 'pt', 'a4');

            const { registros, fileName } = this.getPDFData();
            if (!registros.length) {
                alert("No hay registros para exportar.");
                return;
            }

            this.setLoadingState(true);
            const imageDataUrl = await this.generateImage(registros);
            this.addImageToPDF(pdf, imageDataUrl);
            
            pdf.save(`${fileName}.pdf`);
            this.closeModal();

        } catch (error) {
            console.error('Error generating PDF:', error);
            alert('Error al generar el PDF. Por favor, intente de nuevo.');
        } finally {
            this.setLoadingState(false);
        }
    }

    getPDFData() {
        if (this.allRegistros) {
            const registros = app.registroManager.getAllSorted();
            const fileName = this.generateAllRegistrosFileName(registros);
            return { registros, fileName };
        } else if (this.currentRegistro) {
            const fileName = this.generateSingleRegistroFileName(this.currentRegistro);
            return { registros: [this.currentRegistro], fileName };
        }
        return { registros: [], fileName: "Autorregistro_Insomnio" };
    }

    generateAllRegistrosFileName(registros) {
        if (registros.length === 0) return "Todos_Autorregistros_Insomnio";
        
        const firstDate = Utils.formatDate(registros[0].fecha).replace(/\//g, '-');
        const lastDate = Utils.formatDate(registros[registros.length - 1].fecha).replace(/\//g, '-');
        const sanitizedName = Utils.sanitizeHTML(registros[0].nombre || 'Usuario').replace(/[^a-zA-Z0-9_-]/g, '_');
        
        return `Todos_Autorregistros_Insomnio_${sanitizedName}_${firstDate}_a_${lastDate}`;
    }

    generateSingleRegistroFileName(registro) {
        const recordDate = Utils.formatDate(registro.fecha).replace(/\//g, '-');
        const sanitizedName = Utils.sanitizeHTML(registro.nombre || 'Usuario').replace(/[^a-zA-Z0-9_-]/g, '_');
        return `Autorregistro_Insomnio_${recordDate}_${sanitizedName}`;
    }

    addImageToPDF(pdf, imageDataUrl) {
        const imgProps = pdf.getImageProperties(imageDataUrl);
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const imgWidth = pdfWidth - 40;
        const imgHeight = (imgProps.height * imgWidth) / imgProps.width;
        const pageHeight = pdf.internal.pageSize.getHeight() - 40;

        let heightLeft = imgHeight;
        let position = 0;

        pdf.addImage(imageDataUrl, 'PNG', 20, position + 20, imgWidth, imgHeight);
        heightLeft -= pageHeight;

        while (heightLeft > 0) {
            position -= pageHeight;
            pdf.addPage();
            pdf.addImage(imageDataUrl, 'PNG', 20, position + 20, imgWidth, imgHeight);
            heightLeft -= pageHeight;
        }
    }

    setLoadingState(isLoading) {
        if (this.downloadBtn) {
            this.downloadBtn.textContent = isLoading ? 'Generando PDF...' : 'Descargar PDF Definitivo';
            this.downloadBtn.disabled = isLoading;
        }
    }

    closeModal() {
        this.modal.style.display = 'none';
        // Return focus to trigger button if available
        if (this.currentRegistro) {
            const triggerButton = document.querySelector(`[data-id="${this.currentRegistro.id}"].export-single-preview`);
            triggerButton?.focus();
        }
    }

    checkLibraries() {
        return typeof html2canvas !== 'undefined';
    }

    checkJsPDF() {
        if (typeof window.jspdf === 'undefined') {
            alert('Error: La librería jsPDF no se pudo cargar. Verifique su conexión a internet.');
            return false;
        }
        return true;
    }
}

// Manejo de registros
class RegistroManager {
    constructor() {
        this.registros = this.loadRegistros();
        this.container = document.getElementById('registrosGuardadosContainer');
        this.exportAllBtn = document.getElementById('exportarTodosConPreviewBtn');
        this.eventListenerAttached = false;
        
        this.init();
    }

    init() {
        if (this.container && !this.eventListenerAttached) {
            this.container.addEventListener('click', (e) => this.handleRegistroActions(e));
            this.eventListenerAttached = true;
        }

        if (this.exportAllBtn) {
            this.exportAllBtn.addEventListener('click', () => this.exportAll());
        }
    }

    loadRegistros() {
        try {
            const stored = StorageManager.safeGet(CONFIG.STORAGE_KEYS.REGISTROS);
            return stored ? JSON.parse(stored) : [];
        } catch (error) {
            console.error('Error parsing stored registros:', error);
            return [];
        }
    }

    saveRegistros() {
        return StorageManager.safeSet(CONFIG.STORAGE_KEYS.REGISTROS, JSON.stringify(this.registros));
    }

    addRegistro(data) {
        const errors = DataValidator.validateRegistro(data);
        if (errors.length > 0) {
            throw new Error('Errores de validación:\n' + errors.join('\n'));
        }

        data.id = Utils.generateId();
        this.registros.push(data);
        
        if (this.saveRegistros()) {
            StorageManager.safeSet(CONFIG.STORAGE_KEYS.USER_NAME, data.nombre);
            return data;
        }
        throw new Error('Error al guardar el registro');
    }

    updateRegistro(id, data) {
        const errors = DataValidator.validateRegistro(data);
        if (errors.length > 0) {
            throw new Error('Errores de validación:\n' + errors.join('\n'));
        }

        const index = this.registros.findIndex(r => r.id.toString() === id.toString());
        if (index === -1) {
            throw new Error('Registro no encontrado');
        }

        this.registros[index] = { ...this.registros[index], ...data };
        
        if (this.saveRegistros()) {
            StorageManager.safeSet(CONFIG.STORAGE_KEYS.USER_NAME, data.nombre);
            return this.registros[index];
        }
        throw new Error('Error al actualizar el registro');
    }

    deleteRegistro(id) {
        this.registros = this.registros.filter(r => r.id.toString() !== id.toString());
        return this.saveRegistros();
    }

    getRegistro(id) {
        return this.registros.find(r => r.id.toString() === id.toString());
    }

    getAllSorted() {
        return [...this.registros].sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
    }

    deleteAll() {
        this.registros = [];
        StorageManager.safeRemove(CONFIG.STORAGE_KEYS.REGISTROS);
        StorageManager.safeRemove(CONFIG.STORAGE_KEYS.USER_NAME);
        return true;
    }

    render() {
        if (!this.container) return;

        this.container.innerHTML = '';

        if (this.registros.length === 0) {
            this.container.innerHTML = '<p>Aún no hay registros guardados.</p>';
            if (this.exportAllBtn) this.exportAllBtn.style.display = 'none';
            return;
        }

        if (this.exportAllBtn) this.exportAllBtn.style.display = 'inline-block';

        const sortedRegistros = [...this.registros].sort((a, b) => 
            new Date(b.fecha) - new Date(a.fecha) || b.id - a.id
        );

        sortedRegistros.forEach(registro => {
            const div = this.createRegistroElement(registro);
            this.container.appendChild(div);
        });
    }

    createRegistroElement(registro) {
        const div = document.createElement('div');
        div.classList.add('registro-item');

        const displayDate = Utils.formatDate(registro.fecha);
        const sanitizedName = Utils.sanitizeHTML(registro.nombre || 'N/A');
        const sanitizedCalidad = Utils.sanitizeHTML(registro.calidadSueno || 'N/A');

        div.innerHTML = `
            <div class="registro-item-header">
                <h4>Registro del ${displayDate} (Nombre: ${sanitizedName})</h4>
                <p><strong>Calidad del sueño:</strong> ${sanitizedCalidad} / 5</p>
            </div>
            <div class="registro-item-actions">
                <button class="button load-registro" data-id="${registro.id}" aria-label="Cargar registro para editar">Cargar/Editar</button>
                <button class="button export-single-preview" data-id="${registro.id}" aria-label="Previsualizar y exportar registro a PDF">Previsualizar/Exportar PDF</button>
                <button class="button danger delete-registro" data-id="${registro.id}" aria-label="Eliminar registro permanentemente">Eliminar</button>
            </div>
        `;

        return div;
    }

    handleRegistroActions(e) {
        const target = e.target;
        const registroId = target.dataset.id;

        if (!registroId) return;

        if (target.classList.contains('load-registro')) {
            this.loadRegistroForEdit(registroId);
        } else if (target.classList.contains('export-single-preview')) {
            this.exportSingle(registroId);
        } else if (target.classList.contains('delete-registro')) {
            this.confirmDelete(registroId);
        }
    }

    loadRegistroForEdit(id) {
        const registro = this.getRegistro(id);
        if (registro) {
            app.formManager.loadRegistro(registro);
        }
    }

    exportSingle(id) {
        const registro = this.getRegistro(id);
        if (registro) {
            app.pdfGenerator.showPreview([registro], false);
        }
    }

    exportAll() {
        if (this.registros.length === 0) {
            alert("No hay registros para exportar.");
            return;
        }
        const sortedRegistros = this.getAllSorted();
        app.pdfGenerator.showPreview(sortedRegistros, true);
    }

    confirmDelete(id) {
        if (confirm('¿Estás seguro de que quieres eliminar este registro?')) {
            if (this.deleteRegistro(id)) {
                this.render();
            }
        }
    }
}

// Manejo del formulario
class FormManager {
    constructor() {
        this.form = document.getElementById('insomniaForm');
        this.submitBtn = document.getElementById('submitBtn');
        this.clearBtn = document.getElementById('clearFormBtn');
        this.editingIdInput = document.getElementById('editingRegistroId');
        this.fechaInput = document.getElementById('fecha');
        this.nombreInput = document.getElementById('nombre');
        
        this.init();
    }

    init() {
        if (!this.form) return;

        this.form.addEventListener('submit', (e) => this.handleSubmit(e));
        this.clearBtn?.addEventListener('click', () => this.resetForm());
        
        this.initializeForm();
        this.setupNamePersistence();
    }

    initializeForm() {
        // Set current date
        if (this.fechaInput && !this.fechaInput.value) {
            this.fechaInput.value = Utils.getCurrentDate();
        }

        // Load saved name
        if (this.nombreInput) {
            const savedName = StorageManager.safeGet(CONFIG.STORAGE_KEYS.USER_NAME);
            if (savedName) {
                this.nombreInput.value = savedName;
            }
        }
    }

    setupNamePersistence() {
        if (this.nombreInput) {
            this.nombreInput.addEventListener('change', (e) => {
                StorageManager.safeSet(CONFIG.STORAGE_KEYS.USER_NAME, e.target.value);
            });
        }
    }

    handleSubmit(e) {
        e.preventDefault();

        try {
            const formData = this.getFormData();
            const editingId = this.editingIdInput?.value;

            if (editingId) {
                app.registroManager.updateRegistro(editingId, formData);
                alert('Registro actualizado exitosamente!');
            } else {
                app.registroManager.addRegistro(formData);
                alert('Registro guardado exitosamente!');
            }

            app.registroManager.render();
            this.resetForm();

        } catch (error) {
            console.error('Error saving registro:', error);
            alert(error.message || 'Error al guardar el registro. Por favor, intente de nuevo.');
        }
    }

    getFormData() {
        const formData = new FormData(this.form);
        const data = {};

        for (let [key, value] of formData.entries()) {
            const element = this.form.elements[key];
            if (element.type === 'checkbox') {
                data[key] = element.checked;
            } else {
                data[key] = value.trim();
            }
        }

        return data;
    }

    loadRegistro(registro) {
        this.resetForm();
        
        if (this.editingIdInput) this.editingIdInput.value = registro.id;
        if (this.submitBtn) this.submitBtn.textContent = 'Actualizar Registro';

        for (const key in registro) {
            const element = this.form.elements[key];
            if (element) {
                if (element.type === 'checkbox') {
                    element.checked = registro[key];
                } else {
                    element.value = registro[key];
                }
            }
        }

        this.form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    resetForm() {
        this.form.reset();
        
        if (this.editingIdInput) this.editingIdInput.value = '';
        if (this.submitBtn) this.submitBtn.textContent = 'Guardar Registro';
        if (this.fechaInput) this.fechaInput.value = Utils.getCurrentDate();
        if (this.nombreInput) {
            this.nombreInput.value = StorageManager.safeGet(CONFIG.STORAGE_KEYS.USER_NAME) || '';
        }

        this.form.scrollIntoView({ behavior: 'smooth' });
    }
}

// Verificador de librerías
class LibraryChecker {
    static check() {
        const missingLibs = [];
        
        if (typeof html2canvas === 'undefined') {
            missingLibs.push('html2canvas');
        }
        if (typeof window.jspdf === 'undefined') {
            missingLibs.push('jsPDF');
        }

        if (missingLibs.length > 0) {
            this.showWarning(missingLibs);
        }
    }

    static showWarning(missingLibs) {
        console.warn('Missing libraries:', missingLibs);
        
        const warningMsg = document.createElement('div');
        warningMsg.style.cssText = 'background: #fff3cd; border: 1px solid #ffeaa7; color: #856404; padding: 10px; margin: 10px 0; border-radius: 5px; text-align: center;';
        warningMsg.innerHTML = `⚠️ Advertencia: No se pudieron cargar algunas librerías (${missingLibs.join(', ')}). La exportación a PDF podría no funcionar correctamente.`;
        
        const container = document.querySelector('.container');
        if (container) {
            container.insertBefore(warningMsg, container.firstChild);
        }
    }
}

// Aplicación principal
class InsomniaApp {
    constructor() {
        this.themeManager = null;
        this.recommendationsManager = null;
        this.registroManager = null;
        this.formManager = null;
        this.pdfGenerator = null;
    }

    init() {
        console.log('✅ Iniciando aplicación refactorizada');

        // Initialize managers
        this.themeManager = new ThemeManager();
        this.recommendationsManager = new RecommendationsManager();
        this.registroManager = new RegistroManager();
        this.formManager = new FormManager();
        this.pdfGenerator = new PDFGenerator();

        // Setup delete all button
        this.setupDeleteAllButton();

        // Check libraries
        setTimeout(() => LibraryChecker.check(), 1000);

        // Initial render
        this.registroManager.render();

        console.log('🎉 Aplicación inicializada correctamente');
    }

    setupDeleteAllButton() {
        const deleteAllBtn = document.getElementById('borrarTodosBtn');
        if (deleteAllBtn) {
            deleteAllBtn.addEventListener('click', () => {
                if (confirm('¿Estás seguro de que quieres borrar TODOS tus registros de insomnio guardados localmente? Esta acción no se puede deshacer.')) {
                    try {
                        this.registroManager.deleteAll();
                        this.registroManager.render();
                        this.formManager.resetForm();
                        alert('Datos borrados. Recarga la página.');
                        window.location.reload();
                    } catch (e) {
                        alert('Error al borrar los datos: ' + e.message);
                    }
                }
            });
        }
    }
}

// Inicialización global
let app;

document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Aplicación refactorizada cargada');
    app = new InsomniaApp();
    app.init();
});

// Exportar para uso global si es necesario
window.InsomniaApp = InsomniaApp;